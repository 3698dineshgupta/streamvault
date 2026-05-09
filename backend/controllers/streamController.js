/**
 * Proxy Stream Controller
 * ═══════════════════════════════════════════════════════════════
 * This is the core of StreamVault's security model.
 *
 * HOW IT WORKS:
 * 1. Client requests /api/stream/:encryptedId?token=abc123
 * 2. We verify the short-lived stream token (JWT-like HMAC)
 * 3. We decrypt the encrypted video ID to get the MongoDB _id
 * 4. We fetch the video doc (with encrypted source URL) from DB
 * 5. We decrypt the source URL (never leaves this server)
 * 6. We make a server-side HTTP request to the private storage
 * 7. We pipe the response back to the client, supporting Range requests
 *
 * The client NEVER sees the real storage URL.
 * All stream URLs expire (default 1 hour).
 * ═══════════════════════════════════════════════════════════════
 */

const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');
const ytdl = require('@distube/ytdl-core');
const Video = require('../models/Video');
const { verifyStreamToken, decryptVideoId, decryptSourceUrl } = require('../utils/tokenUtils');

// ─────────────────────────────────────────────
// MP4 Proxy Stream (supports HTTP Range requests)
// Range requests are essential for video seeking
// ─────────────────────────────────────────────
const proxyMp4Stream = async (req, res) => {
  try {
    const { encryptedId } = req.params;
    const { token } = req.query;

    // Step 1: Verify the stream token
    let mongoId;
    try {
      mongoId = decryptVideoId(encryptedId);
      verifyStreamToken(token, encryptedId);
    } catch (err) {
      return res.status(403).json({ error: `Access denied: ${err.message}` });
    }

    // Step 2: Fetch video from DB (with encrypted source URL)
    const video = await Video.findById(mongoId).select('+encryptedSourceUrl');
    if (!video || !video.isPublished) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Step 3: Decrypt the private storage URL
    let sourceUrl = decryptSourceUrl(video.encryptedSourceUrl);

    // YouTube Extraction Logic
    if (sourceUrl.includes('youtube.com') || sourceUrl.includes('youtu.be')) {
      try {
        const info = await ytdl.getInfo(sourceUrl, {
          requestOptions: {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
              'Sec-Fetch-Mode': 'navigate',
            }
          }
        });
        const format = ytdl.chooseFormat(info.formats, { 
          quality: 'highest', 
          filter: 'videoandaudio' 
        });
        if (format && format.url) {
          sourceUrl = format.url;
        } else {
          throw new Error('No streamable format found');
        }
      } catch (ytdlErr) {
        console.error('YouTube extraction failed:', ytdlErr.message);
        return res.status(500).json({ error: 'Failed to extract YouTube stream' });
      }
    }

    // Step 4: Handle Range header for seeking support
    const rangeHeader = req.headers.range;
    const requestHeaders = {};

    if (rangeHeader) {
      // Forward the range request to private storage
      requestHeaders['Range'] = rangeHeader;
    }

    // Step 5: Fetch from private storage (server-side, URL never exposed)
    let upstreamRes;
    try {
      // Check if sourceUrl is a local file path or HTTP URL
      if (sourceUrl.startsWith('/') || sourceUrl.startsWith('./')) {
        return streamLocalFile(req, res, sourceUrl, video);
      }

      upstreamRes = await fetch(sourceUrl, {
        headers: requestHeaders,
        timeout: 10000,
      });
    } catch (fetchErr) {
      console.error('Upstream fetch error:', fetchErr.message);
      return res.status(502).json({ error: 'Could not reach video source' });
    }

    if (!upstreamRes.ok && upstreamRes.status !== 206) {
      return res.status(upstreamRes.status).json({ error: 'Upstream video error' });
    }

    // Step 6: Build response headers
    const contentType = upstreamRes.headers.get('content-type') || 'video/mp4';
    const contentLength = upstreamRes.headers.get('content-length');
    const contentRange = upstreamRes.headers.get('content-range');
    const acceptRanges = upstreamRes.headers.get('accept-ranges') || 'bytes';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'no-store');   // Don't cache - security
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Security: remove headers that could reveal storage origin
    // We deliberately do NOT forward: Server, X-Powered-By, Location, etc.

    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);

    // 206 Partial Content for range requests, 200 for full
    res.status(rangeHeader ? 206 : 200);

    // Step 7: Pipe upstream response to client
    // This streams in chunks - never loads full video into RAM
    upstreamRes.body.pipe(res);

    // Increment view count on first chunk (non-range or start of video)
    if (!rangeHeader || rangeHeader.includes('bytes=0-')) {
      video.incrementViews().catch(console.error);
    }

    // Cleanup on client disconnect
    req.on('close', () => {
      upstreamRes.body.destroy();
    });

  } catch (err) {
    console.error('Stream error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Streaming error' });
    }
  }
};

// ─────────────────────────────────────────────
// HLS Proxy Stream (.m3u8 manifest + .ts segments)
// For HLS, we proxy both the manifest and rewrite
// segment URLs to go through our backend
// ─────────────────────────────────────────────
const proxyHlsManifest = async (req, res) => {
  try {
    const { encryptedId } = req.params;
    const { token } = req.query;

    let mongoId;
    try {
      mongoId = decryptVideoId(encryptedId);
      verifyStreamToken(token, encryptedId);
    } catch (err) {
      return res.status(403).json({ error: `Access denied: ${err.message}` });
    }

    const video = await Video.findById(mongoId).select('+encryptedSourceUrl');
    if (!video || !video.isPublished) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const sourceUrl = decryptSourceUrl(video.encryptedSourceUrl);
    const upstreamRes = await fetch(sourceUrl);
    const manifest = await upstreamRes.text();

    // Rewrite segment URLs in the .m3u8 manifest
    // Original: segment000.ts  →  /api/stream/segment/:encryptedId/segment000.ts?token=...
    const baseUrl = sourceUrl.substring(0, sourceUrl.lastIndexOf('/') + 1);
    const rewrittenManifest = manifest
      .split('\n')
      .map(line => {
        if (line.trim() && !line.startsWith('#')) {
          // It's a segment URL - rewrite to go through our proxy
          const segPath = line.trim().startsWith('http')
            ? line.trim()
            : baseUrl + line.trim();
          const encodedSeg = Buffer.from(segPath).toString('base64url');
          return `/api/stream/segment/${encryptedId}/${encodedSeg}?token=${token}`;
        }
        return line;
      })
      .join('\n');

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Cache-Control', 'no-store');
    res.send(rewrittenManifest);

    video.incrementViews().catch(console.error);

  } catch (err) {
    console.error('HLS manifest error:', err);
    res.status(500).json({ error: 'HLS streaming error' });
  }
};

// Proxy individual HLS segments
const proxyHlsSegment = async (req, res) => {
  try {
    const { encryptedId, encodedSegUrl } = req.params;
    const { token } = req.query;

    try {
      verifyStreamToken(token, encryptedId);
    } catch (err) {
      return res.status(403).json({ error: 'Invalid segment token' });
    }

    const segUrl = Buffer.from(encodedSegUrl, 'base64url').toString();
    const upstreamRes = await fetch(segUrl);

    res.setHeader('Content-Type', 'video/MP2T');
    res.setHeader('Cache-Control', 'no-store');
    upstreamRes.body.pipe(res);

    req.on('close', () => upstreamRes.body.destroy());
  } catch (err) {
    console.error('HLS segment error:', err);
    res.status(500).json({ error: 'Segment streaming error' });
  }
};

// ─────────────────────────────────────────────
// Local file streaming (for development/local storage)
// ─────────────────────────────────────────────
const streamLocalFile = (req, res, filePath, video) => {
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const rangeHeader = req.headers.range;

  if (rangeHeader) {
    // Parse Range: bytes=start-end
    const [, rangeStr] = rangeHeader.replace(/bytes=/, '').split('=');
    const parts = rangeStr ? rangeStr.split('-') : (rangeHeader.replace(/bytes=/, '')).split('-');

    // Simpler parse
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    const start = parseInt(match[1]) || 0;
    const end = match[2] ? parseInt(match[2]) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
      'Cache-Control': 'no-store',
    });

    const stream = fs.createReadStream(filePath, { start, end });
    stream.pipe(res);
    req.on('close', () => stream.destroy());
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    });
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
    req.on('close', () => stream.destroy());
    video.incrementViews().catch(console.error);
  }
};

// Generate a secure stream URL for a video (called by frontend API)
const getStreamUrl = async (req, res) => {
  try {
    const { id } = req.params;
    const video = await Video.findOne({ slug: id, isPublished: true }).select('+encryptedSourceUrl');
    if (!video) return res.status(404).json({ error: 'Video not found' });

    const { encryptVideoId, generateStreamToken } = require('../utils/tokenUtils');
    const encryptedId = encryptVideoId(video._id.toString());
    const token = generateStreamToken({
      videoId: encryptedId,
      userId: req.user ? req.user._id.toString() : 'guest',
      clientIp: req.ip,
    });

    const sourceUrl = decryptSourceUrl(video.encryptedSourceUrl);
    const isYouTube = sourceUrl.includes('youtube.com') || sourceUrl.includes('youtu.be');

    let endpoint;
    let streamType = video.streamType;

    if (isYouTube) {
      endpoint = sourceUrl;
      streamType = 'youtube';
    } else {
      endpoint = video.streamType === 'hls'
        ? `/api/stream/hls/${encryptedId}?token=${token}`
        : `/api/stream/${encryptedId}?token=${token}`;
    }

    res.json({
      streamUrl: endpoint,
      streamType: streamType,
      expiresIn: isYouTube ? null : (parseInt(process.env.TOKEN_EXPIRY) || 3600),
    });
  } catch (err) {
    console.error('getStreamUrl error:', err);
    res.status(500).json({ error: 'Could not generate stream URL' });
  }
};

module.exports = {
  proxyMp4Stream,
  proxyHlsManifest,
  proxyHlsSegment,
  getStreamUrl,
};

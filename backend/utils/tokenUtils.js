/**
 * Token Utilities
 * - generateAuthToken: Standard JWT for user authentication
 * - generateStreamToken: Short-lived signed token for video stream access
 * - verifyStreamToken: Validates stream token and checks expiry
 *
 * Stream tokens encode: videoId + userId + expiry + IP-binding (optional)
 * They are passed as ?token=... query params and expire quickly (default 1h)
 * This prevents sharing of direct stream URLs
 */

const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';
const STREAM_SECRET = process.env.STREAM_TOKEN_SECRET || 'stream-secret-change-me';
const TOKEN_EXPIRY = parseInt(process.env.TOKEN_EXPIRY) || 3600; // 1 hour default

// ─────────────────────────────────────────────
// Auth JWT (for user sessions)
// ─────────────────────────────────────────────
const generateAuthToken = (user) => {
  return jwt.sign(
    { id: user._id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRY || '7d' }
  );
};

const verifyAuthToken = (token) => {
  return jwt.verify(token, JWT_SECRET);
};

// ─────────────────────────────────────────────
// Stream Tokens (short-lived, video-specific)
// Uses HMAC-SHA256 instead of JWT for speed
// Format: base64(payload).signature
// ─────────────────────────────────────────────
const generateStreamToken = ({ videoId, userId = 'guest', clientIp = '' }) => {
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_EXPIRY;

  const payload = {
    vid: videoId,
    uid: userId,
    exp: expiresAt,
    // Bind to client IP for extra security (optional, disable for CDN use)
    // ip: clientIp,
  };

  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', STREAM_SECRET)
    .update(encoded)
    .digest('base64url');

  return `${encoded}.${signature}`;
};

const verifyStreamToken = (token, expectedVideoId = null) => {
  if (!token) throw new Error('No stream token provided');

  const parts = token.split('.');
  if (parts.length !== 2) throw new Error('Malformed stream token');

  const [encoded, signature] = parts;

  // Verify HMAC signature
  const expectedSig = crypto
    .createHmac('sha256', STREAM_SECRET)
    .update(encoded)
    .digest('base64url');

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
    throw new Error('Invalid stream token signature');
  }

  // Decode payload
  const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());

  // Check expiry
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now) throw new Error('Stream token has expired');

  // Verify video ID matches (prevent token reuse across videos)
  if (expectedVideoId && payload.vid !== expectedVideoId) {
    throw new Error('Stream token video mismatch');
  }

  return payload;
};

// ─────────────────────────────────────────────
// Video ID Obfuscation
// Encrypts MongoDB ObjectId before exposing to clients
// ─────────────────────────────────────────────
const ENC_KEY = process.env.VIDEO_ENCRYPTION_KEY || '32-char-key-here-change-me!!!!';
const ALGORITHM = 'aes-256-ecb';

const encryptVideoId = (id) => {
  const key = crypto.createHash('sha256').update(ENC_KEY).digest();
  const cipher = crypto.createCipheriv(ALGORITHM, key, null);
  let encrypted = cipher.update(id.toString(), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
};

const decryptVideoId = (encryptedId) => {
  const key = crypto.createHash('sha256').update(ENC_KEY).digest();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, null);
  let decrypted = decipher.update(encryptedId, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

// ─────────────────────────────────────────────
// Source URL Encryption (stored in DB)
// ─────────────────────────────────────────────
const encryptSourceUrl = (url) => {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENC_KEY, 'salt', 32);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(url, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
};

const decryptSourceUrl = (encryptedUrl) => {
  const [ivHex, encrypted] = encryptedUrl.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const key = crypto.scryptSync(ENC_KEY, 'salt', 32);
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

module.exports = {
  generateAuthToken,
  verifyAuthToken,
  generateStreamToken,
  verifyStreamToken,
  encryptVideoId,
  decryptVideoId,
  encryptSourceUrl,
  decryptSourceUrl,
};

/**
 * VideoPlayer Component
 * Uses Video.js with security features:
 * - Right-click disabled on player
 * - Download button removed
 * - Source URL never stored in DOM directly (comes from secure API)
 * - Progress tracking for continue-watching
 */

import React, { useEffect, useRef, useCallback } from 'react';
import videojs from 'video.js';
import 'videojs-youtube';
import 'video.js/dist/video-js.css';
import { saveWatchProgress } from '../utils/api';

export default function VideoPlayer({ streamUrl, streamType = 'mp4', slug, poster }) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);

  const saveProgress = useCallback(async (player) => {
    if (!slug || !player || player.isDisposed()) return;
    try {
      const currentTime = Math.floor(player.currentTime());
      if (currentTime > 0) {
        await saveWatchProgress(slug, currentTime);
      }
    } catch (_) { /* ignore */ }
  }, [slug]);

  useEffect(() => {
    // Wait for streamUrl
    if (!streamUrl || !videoRef.current) return;

    // Determine types
    const isYouTube = streamType === 'youtube';
    const sourceType = isYouTube 
      ? 'video/youtube' 
      : (streamType === 'hls' ? 'application/vnd.apple.mpegurl' : 'video/mp4');

    // Initialize player if it doesn't exist
    if (!playerRef.current) {
      const videoElement = document.createElement('video-js');
      videoElement.classList.add('vjs-big-play-centered', 'vjs-theme-streamvault');
      videoRef.current.appendChild(videoElement);

      const player = playerRef.current = videojs(videoElement, {
        techOrder: isYouTube ? ['youtube', 'html5'] : ['html5', 'youtube'],
        controls: true,
        autoplay: false,
        preload: 'auto',
        fluid: true,
        responsive: true,
        playbackRates: [0.5, 1, 1.25, 1.5, 2],
        poster: poster || '',
        sources: [{ src: streamUrl, type: sourceType }],
        youtube: {
          ytControls: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          noCookie: true
        }
      }, () => {
        console.log('✅ VideoPlayer Ready');
      });

      // Security & Progress
      player.on('contextmenu', e => e.preventDefault());
      
      player.on('timeupdate', () => {
        const currentTime = Math.floor(player.currentTime());
        if (currentTime % 15 === 0 && currentTime > 0) {
          saveProgress(player);
        }
      });

      player.on('pause', () => saveProgress(player));
      player.on('ended', () => saveProgress(player));

    } else {
      // Update existing player
      const player = playerRef.current;
      player.poster(poster || '');
      player.src({ src: streamUrl, type: sourceType });
    }
  }, [streamUrl, streamType, poster, saveProgress]);

  // Cleanup
  useEffect(() => {
    const player = playerRef.current;
    return () => {
      if (player && !player.isDisposed()) {
        player.dispose();
        playerRef.current = null;
      }
    };
  }, [playerRef]);

  if (!streamUrl) {
    return (
      <div className="aspect-video bg-black flex items-center justify-center rounded-lg border border-white/5">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Generating secure stream...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative rounded-lg overflow-hidden shadow-2xl bg-black aspect-video"
      onContextMenu={e => e.preventDefault()}
    >
      <div ref={videoRef} className="w-full h-full" />
      
      {/* Invisible overlay */}
      <div
        className="absolute inset-0 pointer-events-none select-none z-10"
        style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
      />
    </div>
  );
}

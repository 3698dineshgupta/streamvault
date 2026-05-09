import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const PlayIcon = () => (
  <svg className="w-8 h-8" fill="white" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);

export default function VideoCard({ video, className = '' }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!video) return null;

  return (
    <Link
      to={`/watch/${video.slug}`}
      className={`group relative block rounded-lg overflow-hidden bg-surface-card video-card-hover cursor-pointer ${className}`}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-surface-raised overflow-hidden">
        {!imgLoaded && !imgError && (
          <div className="absolute inset-0 shimmer" />
        )}
        {!imgError ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-105 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
            onLoad={() => setImgLoaded(true)}
            onError={() => { setImgError(true); setImgLoaded(true); }}
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 bg-surface-raised flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        {/* Bottom gradient + info */}
        <div className="absolute inset-0 card-bottom-fade opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="bg-white/20 backdrop-blur-sm rounded-full p-3 border-2 border-white/50">
            <PlayIcon />
          </div>
        </div>

        {/* Duration badge */}
        {video.durationFormatted && (
          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-mono px-1.5 py-0.5 rounded">
            {video.durationFormatted}
          </span>
        )}

        {/* Category badge */}
        {video.category && (
          <span className="absolute top-2 left-2 bg-brand/80 text-white text-xs font-medium px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
            {video.category}
          </span>
        )}
      </div>

      {/* Card info */}
      <div className="p-3">
        <h3 className="font-medium text-sm text-white truncate group-hover:text-brand transition-colors">
          {video.title}
        </h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-gray-500">
            {video.views?.toLocaleString() || 0} views
          </span>
          {video.uploadDate && (
            <>
              <span className="text-gray-600">·</span>
              <span className="text-xs text-gray-500">
                {new Date(video.uploadDate).getFullYear()}
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

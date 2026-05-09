import React from 'react';
import { Link } from 'react-router-dom';

const PlayIcon = () => (
  <svg className="w-5 h-5" fill="white" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);

export default function HeroBanner({ video }) {
  if (!video) {
    return (
      <div className="relative h-[70vh] bg-surface-raised shimmer" />
    );
  }

  return (
    <div className="relative h-[70vh] min-h-[400px] overflow-hidden">
      {/* Background image */}
      <img
        src={video.thumbnail}
        alt={video.title}
        className="absolute inset-0 w-full h-full object-cover scale-105"
        style={{ filter: 'brightness(0.5)' }}
      />

      {/* Gradient overlay */}
      <div className="hero-gradient absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col justify-end px-8 sm:px-16 pb-16 max-w-2xl animate-slide-up">
        <div className="mb-4">
          <span className="bg-brand text-white text-xs font-bold uppercase tracking-widest px-3 py-1 rounded">
            {video.category || 'Featured'}
          </span>
        </div>

        <h1 className="font-display text-5xl sm:text-7xl tracking-wider text-white mb-4 leading-none">
          {video.title}
        </h1>

        {video.description && (
          <p className="text-gray-300 text-sm sm:text-base leading-relaxed mb-6 line-clamp-3 max-w-lg">
            {video.description}
          </p>
        )}

        <div className="flex items-center gap-4">
          <Link
            to={`/watch/${video.slug}`}
            className="flex items-center gap-2 bg-white text-black font-bold px-6 py-3 rounded hover:bg-gray-200 transition-colors"
          >
            <PlayIcon />
            Play
          </Link>
          <Link
            to={`/watch/${video.slug}`}
            className="flex items-center gap-2 bg-white/20 backdrop-blur text-white font-medium px-6 py-3 rounded hover:bg-white/30 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            More Info
          </Link>
        </div>

        {video.durationFormatted && (
          <p className="text-gray-400 text-xs mt-4">{video.durationFormatted} · {video.views?.toLocaleString()} views</p>
        )}
      </div>
    </div>
  );
}

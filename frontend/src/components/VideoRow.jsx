import React, { useRef } from 'react';
import VideoCard from './VideoCard';

const ChevronLeft = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);

const ChevronRight = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

const SkeletonCard = () => (
  <div className="flex-shrink-0 w-52 rounded-lg overflow-hidden">
    <div className="aspect-video shimmer rounded-t-lg" />
    <div className="p-3 bg-surface-card rounded-b-lg space-y-2">
      <div className="h-3 shimmer rounded w-4/5" />
      <div className="h-2 shimmer rounded w-2/5" />
    </div>
  </div>
);

export default function VideoRow({ title, videos = [], loading = false, className = '' }) {
  const rowRef = useRef(null);

  const scroll = (dir) => {
    if (rowRef.current) {
      rowRef.current.scrollBy({ left: dir * 800, behavior: 'smooth' });
    }
  };

  return (
    <section className={`py-4 ${className}`}>
      {title && (
        <h2 className="text-lg font-semibold text-white px-4 sm:px-8 mb-4 flex items-center gap-2">
          {title}
          <span className="text-brand text-sm font-normal ml-2 opacity-0 hover:opacity-100 cursor-pointer transition-opacity">
            See all →
          </span>
        </h2>
      )}

      <div className="relative group/row">
        {/* Left arrow */}
        <button
          onClick={() => scroll(-1)}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-black/70 hover:bg-black/90 p-2 rounded-r opacity-0 group-hover/row:opacity-100 transition-opacity duration-200"
          style={{ top: '40%' }}
        >
          <ChevronLeft />
        </button>

        {/* Scrollable row */}
        <div
          ref={rowRef}
          className="flex gap-3 overflow-x-auto carousel-scroll px-4 sm:px-8 pb-2"
        >
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : videos.map(v => (
                <VideoCard
                  key={v._id || v.slug}
                  video={v}
                  className="flex-shrink-0 w-52"
                />
              ))
          }
          {!loading && videos.length === 0 && (
            <p className="text-gray-500 text-sm py-8">No videos found.</p>
          )}
        </div>

        {/* Right arrow */}
        <button
          onClick={() => scroll(1)}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-black/70 hover:bg-black/90 p-2 rounded-l opacity-0 group-hover/row:opacity-100 transition-opacity duration-200"
          style={{ top: '40%' }}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}

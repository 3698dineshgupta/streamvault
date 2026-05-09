import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import { fetchVideos } from '../utils/api';

export default function CategoryPage() {
  const { name } = useParams();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('uploadDate');

  useEffect(() => {
    setLoading(true);
    fetchVideos({ category: decodeURIComponent(name), sort, limit: 40 })
      .then(data => setVideos(data.videos || []))
      .catch(() => setVideos([]))
      .finally(() => setLoading(false));
  }, [name, sort]);

  return (
    <div className="pt-24 min-h-screen px-4 sm:px-8 max-w-screen-xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-white">{decodeURIComponent(name)}</h1>
        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
          className="bg-surface-raised border border-white/10 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-brand"
        >
          <option value="uploadDate">Newest</option>
          <option value="views">Most Viewed</option>
          <option value="title">A-Z</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="rounded-lg overflow-hidden">
              <div className="aspect-video shimmer rounded-t-lg" />
              <div className="p-3 bg-surface-card rounded-b-lg space-y-2">
                <div className="h-3 shimmer rounded w-4/5" />
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <p className="text-gray-500 text-center py-20">No videos in this category.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {videos.map(v => <VideoCard key={v._id} video={v} />)}
        </div>
      )}
    </div>
  );
}

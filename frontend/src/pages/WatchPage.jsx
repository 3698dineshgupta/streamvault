import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import VideoPlayer from '../components/VideoPlayer';
import VideoRow from '../components/VideoRow';
import { fetchVideoBySlug, getStreamUrl, fetchVideos } from '../utils/api';

export default function WatchPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [video, setVideo] = useState(null);
  const [streamData, setStreamData] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      setStreamData(null);
      try {
        // Fetch video metadata
        const { video: vid } = await fetchVideoBySlug(slug);
        setVideo(vid);

        // Fetch secure stream URL (token generated server-side)
        const stream = await getStreamUrl(slug);
        setStreamData(stream);

        // Load related videos
        fetchVideos({ category: vid.category, limit: 10 })
          .then(d => setRelated((d.videos || []).filter(v => v.slug !== slug)))
          .catch(() => {});
      } catch (err) {
        setError(err.error || 'Video not found');
      } finally {
        setLoading(false);
      }
    };
    if (slug) load();
  }, [slug]);

  if (loading) {
    return (
      <div className="pt-16 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pt-16 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error}</p>
          <button onClick={() => navigate('/')} className="text-brand hover:underline">← Back to Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-16 min-h-screen animate-fade-in">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

          {/* Player column */}
          <div className="xl:col-span-2">
            <VideoPlayer
              streamUrl={streamData?.streamUrl}
              streamType={streamData?.streamType}
              slug={slug}
              poster={video?.thumbnail}
            />

            {/* Video info */}
            <div className="mt-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{video?.title}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-400">
                {video?.category && (
                  <span className="bg-brand/20 text-brand border border-brand/30 px-2 py-0.5 rounded text-xs font-medium">
                    {video.category}
                  </span>
                )}
                <span>{video?.views?.toLocaleString()} views</span>
                <span>·</span>
                <span>{video?.durationFormatted}</span>
                <span>·</span>
                <span>{new Date(video?.uploadDate).toLocaleDateString()}</span>
              </div>

              {video?.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {video.tags.map(tag => (
                    <span key={tag} className="text-xs text-gray-500 bg-surface-raised px-2 py-1 rounded">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {video?.description && (
                <p className="mt-4 text-gray-300 text-sm leading-relaxed border-t border-white/10 pt-4">
                  {video.description}
                </p>
              )}

              {/* Security notice */}
              {streamData?.expiresIn && (
                <p className="mt-3 text-xs text-gray-600">
                  🔒 Secure stream · Token expires in {Math.floor(streamData.expiresIn / 60)} minutes
                </p>
              )}
            </div>
          </div>

          {/* Related videos sidebar */}
          <div className="xl:col-span-1">
            <h3 className="text-base font-semibold text-gray-300 mb-4">Up Next</h3>
            <div className="space-y-3">
              {related.slice(0, 8).map(v => (
                <div
                  key={v._id}
                  onClick={() => navigate(`/watch/${v.slug}`)}
                  className="flex gap-3 cursor-pointer group p-2 rounded-lg hover:bg-surface-raised transition-colors"
                >
                  <div className="relative flex-shrink-0 w-32 aspect-video rounded overflow-hidden">
                    <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded font-mono">
                      {v.durationFormatted}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white group-hover:text-brand transition-colors line-clamp-2">
                      {v.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{v.views?.toLocaleString()} views</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Related row */}
        {related.length > 0 && (
          <div className="mt-12">
            <VideoRow title={`More in ${video?.category}`} videos={related} />
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import HeroBanner from '../components/HeroBanner';
import VideoRow from '../components/VideoRow';
import { fetchVideos, fetchRecentVideos, fetchCategories, getContinueWatching } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState(null);
  const [recent, setRecent] = useState([]);
  const [popular, setPopular] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryVideos, setCategoryVideos] = useState({});
  const [continueWatching, setContinueWatching] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [recentData, popularData, catsData] = await Promise.all([
          fetchRecentVideos(),
          fetchVideos({ sort: 'views', limit: 20 }),
          fetchCategories(),
        ]);

        setRecent(recentData.videos || []);
        setPopular(popularData.videos || []);
        setCategories(catsData.categories || []);
        setFeatured((recentData.videos || [])[0] || null);

        // Load first 2 categories
        const cats = (catsData.categories || []).slice(0, 2);
        const catResults = await Promise.all(
          cats.map(cat => fetchVideos({ category: cat, limit: 15 }))
        );
        const catMap = {};
        cats.forEach((cat, i) => { catMap[cat] = catResults[i].videos || []; });
        setCategoryVideos(catMap);
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (user) {
      getContinueWatching()
        .then(data => {
          const vids = (data.continueWatching || []).map(w => w.video).filter(Boolean);
          setContinueWatching(vids);
        })
        .catch(() => {});
    }
  }, [user]);

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <HeroBanner video={featured} />

      {/* Content rows */}
      <div className="relative z-10 -mt-8 space-y-6 pb-16">
        {user && continueWatching.length > 0 && (
          <VideoRow title="Continue Watching" videos={continueWatching} />
        )}

        <VideoRow title="Recently Added" videos={recent} loading={loading} />
        <VideoRow title="Most Popular" videos={popular} loading={loading} />

        {categories.map(cat => (
          <VideoRow
            key={cat}
            title={cat}
            videos={categoryVideos[cat] || []}
            loading={loading && !categoryVideos[cat]}
          />
        ))}
      </div>
    </div>
  );
}

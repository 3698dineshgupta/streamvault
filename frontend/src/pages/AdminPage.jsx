import React, { useState, useEffect } from 'react';
import { adminListVideos, adminAddVideo, adminDeleteVideo, adminGenerateLink } from '../utils/api';

const API_BASE = process.env.REACT_APP_API_URL || '/api';

export default function AdminPage() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [generatedLink, setGeneratedLink] = useState(null);
  const [form, setForm] = useState({
    title: '', slug: '', description: '', thumbnail: '',
    sourceUrl: '', streamType: 'mp4', category: 'General',
    tags: '', duration: '',
  });
  const [formError, setFormError] = useState('');
  const [activeTab, setActiveTab] = useState('videos');

  const loadVideos = () => {
    setLoading(true);
    adminListVideos()
      .then(d => setVideos(d.videos || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadVideos(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setFormError('');
    setAdding(true);
    try {
      await adminAddVideo({
        ...form,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        duration: parseInt(form.duration) || 0,
      });
      setForm({ title: '', slug: '', description: '', thumbnail: '', sourceUrl: '', streamType: 'mp4', category: 'General', tags: '', duration: '' });
      loadVideos();
      setActiveTab('videos');
    } catch (err) {
      setFormError(err.error || 'Failed to add video');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this video?')) return;
    await adminDeleteVideo(id);
    loadVideos();
  };

  const handleGenerateLink = async (id) => {
    try {
      const data = await adminGenerateLink(id);
      setGeneratedLink({ ...data, fullUrl: `${window.location.origin}${data.streamUrl}` });
    } catch (err) {
      alert(err.error || 'Failed to generate link');
    }
  };

  const inputClass = "w-full bg-surface-raised border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-brand transition-colors";

  return (
    <div className="pt-20 min-h-screen px-4 sm:px-8 max-w-screen-xl mx-auto animate-fade-in pb-16">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="bg-brand p-1.5 rounded">
            <svg className="w-5 h-5" fill="white" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
          </span>
          Admin Panel
        </h1>
        <span className="text-xs text-gray-500 bg-surface-raised px-3 py-1 rounded-full border border-white/10">
          {videos.length} videos
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-raised rounded-lg p-1 w-fit mb-8">
        {['videos', 'add'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-md text-sm font-medium transition-colors capitalize ${
              activeTab === tab ? 'bg-brand text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab === 'add' ? '+ Add Video' : 'Manage Videos'}
          </button>
        ))}
      </div>

      {/* Generated Link Modal */}
      {generatedLink && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-surface-overlay border border-white/10 rounded-2xl p-6 max-w-lg w-full">
            <h3 className="text-lg font-bold text-white mb-4">Secure Stream Link Generated</h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-400 mb-1">Stream URL (relative)</p>
                <code className="block bg-surface-raised rounded p-2 text-brand break-all font-mono text-xs">
                  {generatedLink.streamUrl}
                </code>
              </div>
              <div>
                <p className="text-gray-400 mb-1">Expires at</p>
                <p className="text-white">{new Date(generatedLink.expiresAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-gray-400 mb-1">Encrypted Video ID</p>
                <code className="block bg-surface-raised rounded p-2 text-gray-300 break-all font-mono text-xs">
                  {generatedLink.encryptedId}
                </code>
              </div>
            </div>
            <button
              onClick={() => setGeneratedLink(null)}
              className="mt-4 w-full bg-surface-raised hover:bg-surface-card text-white py-2 rounded-lg text-sm transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Videos Tab */}
      {activeTab === 'videos' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400 border-b border-white/10">
                <th className="pb-3 font-medium">Thumbnail</th>
                <th className="pb-3 font-medium">Title</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Views</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={6} className="py-8 text-center text-gray-500">Loading...</td></tr>
              ) : videos.map(v => (
                <tr key={v._id} className="hover:bg-surface-raised/50 transition-colors">
                  <td className="py-3 pr-4">
                    <img src={v.thumbnail} alt="" className="w-20 aspect-video object-cover rounded" />
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-white">{v.title}</p>
                    <p className="text-gray-500 text-xs mt-0.5">/{v.slug}</p>
                  </td>
                  <td className="py-3 pr-4 text-gray-400">{v.category}</td>
                  <td className="py-3 pr-4 text-gray-400">{v.views?.toLocaleString()}</td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs px-2 py-0.5 rounded font-mono ${v.streamType === 'hls' ? 'bg-purple-900/40 text-purple-300' : 'bg-blue-900/40 text-blue-300'}`}>
                      {v.streamType}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleGenerateLink(v._id)}
                        className="text-xs bg-brand/20 hover:bg-brand/40 text-brand border border-brand/30 px-2 py-1 rounded transition-colors"
                      >
                        Link
                      </button>
                      <button
                        onClick={() => handleDelete(v._id)}
                        className="text-xs bg-red-900/20 hover:bg-red-900/40 text-red-400 border border-red-900/30 px-2 py-1 rounded transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Video Tab */}
      {activeTab === 'add' && (
        <div className="max-w-2xl">
          <div className="bg-surface-overlay border border-white/10 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white mb-6">Add New Video</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Title *</label>
                  <input className={inputClass} value={form.title} onChange={e => setForm({...form, title: e.target.value})} required placeholder="Video title" />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Slug * (URL path)</label>
                  <input className={inputClass} value={form.slug} onChange={e => setForm({...form, slug: e.target.value.toLowerCase().replace(/\s+/g, '-')})} required placeholder="my-video-title" />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Source URL * (private - will be encrypted)</label>
                <input className={`${inputClass} font-mono text-xs`} value={form.sourceUrl} onChange={e => setForm({...form, sourceUrl: e.target.value})} required placeholder="https://private-storage.example.com/video.mp4" />
                <p className="text-xs text-gray-600 mt-1">⚠️ This URL is AES-encrypted before storage and never exposed to clients.</p>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Thumbnail URL *</label>
                <input className={inputClass} value={form.thumbnail} onChange={e => setForm({...form, thumbnail: e.target.value})} required placeholder="https://example.com/thumb.jpg" />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Stream Type</label>
                  <select className={inputClass} value={form.streamType} onChange={e => setForm({...form, streamType: e.target.value})}>
                    <option value="mp4">MP4</option>
                    <option value="hls">HLS (.m3u8)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Category</label>
                  <select 
                    className={inputClass} 
                    value={form.category} 
                    onChange={e => setForm({...form, category: e.target.value})}
                  >
                    {['General', 'Movies', 'Series', 'Animation', 'Documentary', 'Music', 'Sports', 'Education'].map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Duration (seconds)</label>
                  <input className={inputClass} type="number" value={form.duration} onChange={e => setForm({...form, duration: e.target.value})} placeholder="3600" />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Tags (comma-separated)</label>
                <input className={inputClass} value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} placeholder="action, thriller, 2024" />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Description</label>
                <textarea className={`${inputClass} resize-none`} rows={3} value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Video description..." />
              </div>

              {formError && (
                <p className="text-red-400 text-sm bg-red-900/20 border border-red-900/30 rounded-lg px-4 py-2">{formError}</p>
              )}

              <button
                type="submit"
                disabled={adding}
                className="w-full bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {adding && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                Add Video
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

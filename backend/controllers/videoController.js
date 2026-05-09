const Video = require('../models/Video');
const { encryptVideoId } = require('../utils/tokenUtils');

// Helper: strip sensitive fields from video doc
const sanitizeVideo = (video) => {
  const obj = video.toObject ? video.toObject() : { ...video };
  delete obj.encryptedSourceUrl;
  obj.encryptedId = encryptVideoId(obj._id.toString());
  return obj;
};

// GET /api/videos - list all published videos
const getAllVideos = async (req, res) => {
  try {
    const { category, sort = 'uploadDate', page = 1, limit = 20 } = req.query;
    const filter = { isPublished: true };
    if (category) filter.category = category;

    const sortMap = {
      uploadDate: { uploadDate: -1 },
      views: { views: -1 },
      title: { title: 1 },
    };

    const videos = await Video.find(filter)
      .sort(sortMap[sort] || { uploadDate: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    const total = await Video.countDocuments(filter);

    res.json({
      videos: videos.map(sanitizeVideo),
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/videos/search?q=term
const searchVideos = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ videos: [] });

    const videos = await Video.find({
      isPublished: true,
      $text: { $search: q },
    }, { score: { $meta: 'textScore' } })
      .sort({ score: { $meta: 'textScore' } })
      .limit(20);

    res.json({ videos: videos.map(sanitizeVideo) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/videos/categories
const getCategories = async (req, res) => {
  try {
    const cats = await Video.distinct('category', { isPublished: true });
    res.json({ categories: cats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/videos/:slug
const getVideoBySlug = async (req, res) => {
  try {
    const video = await Video.findOne({ slug: req.params.slug, isPublished: true });
    if (!video) return res.status(404).json({ error: 'Video not found' });
    res.json({ video: sanitizeVideo(video) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/videos/recent
const getRecentVideos = async (req, res) => {
  try {
    const videos = await Video.find({ isPublished: true })
      .sort({ uploadDate: -1 })
      .limit(10);
    res.json({ videos: videos.map(sanitizeVideo) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/videos/progress/:id - save watch progress
const saveProgress = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Login required' });
    const { progress } = req.body;
    const video = await Video.findOne({ slug: req.params.id });
    if (!video) return res.status(404).json({ error: 'Video not found' });

    // Handle synthetic admin (not in DB)
    if (req.user.id === 'admin' || req.user._id === 'admin') {
      return res.json({ ok: true, message: 'Progress not saved for admin' });
    }

    const User = require('../models/User');
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Update continueWatching
    const existingIdx = user.continueWatching.findIndex(
      w => w.video.toString() === video._id.toString()
    );
    if (existingIdx >= 0) {
      user.continueWatching[existingIdx].progress = progress;
      user.continueWatching[existingIdx].updatedAt = new Date();
    } else {
      user.continueWatching.unshift({ video: video._id, progress });
      if (user.continueWatching.length > 20) user.continueWatching.pop();
    }

    // Add to watch history
    user.watchHistory.unshift({ video: video._id, progress });
    if (user.watchHistory.length > 100) user.watchHistory.pop();

    await user.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getAllVideos, searchVideos, getCategories, getVideoBySlug, getRecentVideos, saveProgress };

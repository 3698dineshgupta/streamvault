const Video = require('../models/Video');
const { encryptSourceUrl, encryptVideoId, generateStreamToken } = require('../utils/tokenUtils');

// POST /api/admin/videos - add new video
const addVideo = async (req, res) => {
  try {
    const { title, slug, description, thumbnail, sourceUrl, streamType, category, tags, duration } = req.body;

    if (!title || !slug || !sourceUrl || !thumbnail)
      return res.status(400).json({ error: 'title, slug, sourceUrl, thumbnail required' });

    // Encrypt the source URL before storing - NEVER store in plain text
    const encryptedSourceUrl = encryptSourceUrl(sourceUrl);

    const durationSec = parseInt(duration) || 0;
    const h = Math.floor(durationSec / 3600);
    const m = Math.floor((durationSec % 3600) / 60);
    const s = durationSec % 60;
    const durationFormatted = h > 0
      ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
      : `${m}:${String(s).padStart(2,'0')}`;

    const video = await Video.create({
      title, slug, description, thumbnail,
      encryptedSourceUrl,
      streamType: streamType || 'mp4',
      category: category || 'General',
      tags: tags || [],
      duration: durationSec,
      durationFormatted,
    });

    res.status(201).json({
      message: 'Video added',
      video: {
        id: video._id,
        encryptedId: encryptVideoId(video._id.toString()),
        title: video.title,
        slug: video.slug,
      }
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Slug already exists' });
    res.status(500).json({ error: err.message });
  }
};

// GET /api/admin/videos - list all videos (admin)
const listVideos = async (req, res) => {
  try {
    const videos = await Video.find().sort({ uploadDate: -1 }).select('-encryptedSourceUrl');
    res.json({ videos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /api/admin/videos/:id
const deleteVideo = async (req, res) => {
  try {
    await Video.findByIdAndDelete(req.params.id);
    res.json({ message: 'Video deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/admin/videos/:id
const updateVideo = async (req, res) => {
  try {
    const { sourceUrl, ...rest } = req.body;
    const update = { ...rest };
    if (sourceUrl) update.encryptedSourceUrl = encryptSourceUrl(sourceUrl);

    const video = await Video.findByIdAndUpdate(req.params.id, update, { new: true })
      .select('-encryptedSourceUrl');
    if (!video) return res.status(404).json({ error: 'Not found' });
    res.json({ video });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/admin/videos/:id/generate-link - generate a secure stream link
const generateSecureLink = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Not found' });

    const encryptedId = encryptVideoId(video._id.toString());
    const token = generateStreamToken({ videoId: encryptedId, userId: 'admin' });
    const expiresIn = parseInt(process.env.TOKEN_EXPIRY) || 3600;

    res.json({
      streamUrl: `/api/stream/${encryptedId}?token=${token}`,
      encryptedId,
      token,
      expiresIn,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { addVideo, listVideos, deleteVideo, updateVideo, generateSecureLink };

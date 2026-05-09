/**
 * Video Model
 * Stores video metadata; actual source URLs are AES-encrypted
 */

const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
    maxlength: 2000,
  },
  thumbnail: {
    type: String,   // URL to thumbnail image
    required: true,
  },
  duration: {
    type: Number,   // Duration in seconds
    default: 0,
  },
  durationFormatted: {
    type: String,   // e.g. "1:23:45"
    default: '0:00',
  },

  /**
   * encryptedSourceUrl: The real video file URL/path is stored AES-encrypted.
   * It is NEVER sent to the client. Only the backend decrypts it when proxying.
   */
  encryptedSourceUrl: {
    type: String,
    required: true,
    select: false,   // Excluded from all queries by default
  },

  /**
   * streamType: 'mp4' or 'hls'
   * Determines how the proxy controller handles streaming
   */
  streamType: {
    type: String,
    enum: ['mp4', 'hls'],
    default: 'mp4',
  },

  category: {
    type: String,
    default: 'General',
    index: true,
  },
  tags: [String],

  views: {
    type: Number,
    default: 0,
    index: true,
  },

  isPublished: {
    type: Boolean,
    default: true,
    index: true,
  },

  uploadDate: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: true,
});

// Text index for search
videoSchema.index({ title: 'text', description: 'text', tags: 'text' });

// Increment view count atomically
videoSchema.methods.incrementViews = function () {
  return this.model('Video').findByIdAndUpdate(
    this._id,
    { $inc: { views: 1 } },
    { new: true }
  );
};

module.exports = mongoose.model('Video', videoSchema);

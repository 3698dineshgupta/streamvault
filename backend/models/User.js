const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role:     { type: String, enum: ['user', 'admin'], default: 'user' },
  watchHistory: [{
    video:     { type: mongoose.Schema.Types.ObjectId, ref: 'Video' },
    progress:  { type: Number, default: 0 },   // seconds watched
    watchedAt: { type: Date, default: Date.now },
  }],
  continueWatching: [{
    video:    { type: mongoose.Schema.Types.ObjectId, ref: 'Video' },
    progress: { type: Number, default: 0 },
    updatedAt:{ type: Date, default: Date.now },
  }],
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);

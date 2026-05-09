const User = require('../models/User');
const { generateAuthToken } = require('../utils/tokenUtils');
const jwt = require('jsonwebtoken');

const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password)
      return res.status(400).json({ error: 'All fields required' });

    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) return res.status(409).json({ error: 'User already exists' });

    const user = await User.create({ username, email, password });
    const token = generateAuthToken(user);
    res.status(201).json({ token, user: { id: user._id, username, email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ error: 'Invalid credentials' });

    const token = generateAuthToken(user);
    res.json({ token, user: { id: user._id, username: user.username, email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getMe = async (req, res) => {
  const user = req.user;
  res.json({ user: { id: user._id, username: user.username, email: user.email, role: user.role } });
};

const getContinueWatching = async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user._id)
      .populate('continueWatching.video', 'title slug thumbnail durationFormatted');
    res.json({ continueWatching: user.continueWatching.slice(0, 10) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    const adminPass = process.env.ADMIN_PASSWORD || 'admin';

    if (username !== adminUser || password !== adminPass) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';
    const token = jwt.sign(
      { id: 'admin', username: adminUser, role: 'admin' },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY || '7d' }
    );

    res.json({
      token,
      user: { id: 'admin', username: adminUser, email: `${adminUser}@streamvault.local`, role: 'admin' }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { register, login, getMe, getContinueWatching, adminLogin };

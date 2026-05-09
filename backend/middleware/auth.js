/**
 * Authentication Middleware
 */

const { verifyAuthToken } = require('../utils/tokenUtils');
const User = require('../models/User');

// Require valid JWT in Authorization header
const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = header.slice(7);
    const decoded = verifyAuthToken(token);

    // Static admin user — no DB lookup needed
    if (decoded.id === 'admin' && decoded.role === 'admin') {
      req.user = { _id: 'admin', username: decoded.username, role: 'admin' };
      return next();
    }

    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Require admin role
const requireAdmin = async (req, res, next) => {
  await requireAuth(req, res, async () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  });
};

// Optional auth - attach user if token present, but don't block
const optionalAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      const token = header.slice(7);
      const decoded = verifyAuthToken(token);
      
      if (decoded.id === 'admin' && decoded.role === 'admin') {
        req.user = { _id: 'admin', username: decoded.username, role: 'admin' };
      } else {
        req.user = await User.findById(decoded.id);
      }
    }
  } catch (_) { /* ignore */ }
  next();
};

module.exports = { requireAuth, requireAdmin, optionalAuth };

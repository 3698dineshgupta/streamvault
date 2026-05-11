/**
 * StreamVault - Main Server Entry Point
 * Secure proxy-based video streaming platform
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');

// Route imports
const videoRoutes = require('./routes/videos');
const streamRoutes = require('./routes/stream');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────
// MongoDB Connection
// ─────────────────────────────────────────────
const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    
    if (!mongoUri) {
      if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
        throw new Error('MONGO_URI environment variable is missing! Please add it to your Vercel project settings.');
      }
      
      console.warn('⚠️ No MONGO_URI provided, starting in-memory DB...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      await mongoose.connect(mongoServer.getUri());
      console.log('✅ MongoDB connected (In-Memory Database)');
      return;
    }

    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB connected natively');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      // In production, we don't exit(1) as it would crash the serverless function repeatedly
      // but we log it clearly
    } else {
      process.exit(1);
    }
  }
};
connectDB();

// ─────────────────────────────────────────────
// Security Middleware
// ─────────────────────────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false,  // Allow video embedding
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      mediaSrc: ["'self'", "blob:"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    }
  }
}));

// CORS - only allow our frontend
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Range'],
  exposedHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length'],
}));

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down.' },
});
app.use(globalLimiter);

// Stricter limiter for streaming endpoints
const streamLimiter = rateLimit({
  windowMs: 60 * 1000,   // 1 minute
  max: 30,               // 30 stream requests per minute
  message: { error: 'Streaming rate limit exceeded.' },
});

// ─────────────────────────────────────────────
// General Middleware
// ─────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ─────────────────────────────────────────────
// Anti-hotlinking Middleware
// Prevents direct embedding from unauthorized origins
// ─────────────────────────────────────────────
app.use('/api/stream', (req, res, next) => {
  const referer = req.headers.referer || req.headers.referrer || '';
  const origin = req.headers.origin || '';
  const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';

  // Allow requests with no referer (direct API calls) or from our frontend
  if (!referer && !origin) return next();
  if (referer.startsWith(allowedOrigin) || origin === allowedOrigin) return next();

  return res.status(403).json({ error: 'Hotlinking not allowed' });
});

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/stream', streamLimiter, streamRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  });
});

// ─────────────────────────────────────────────
// Start Server (only if not in Vercel)
// ─────────────────────────────────────────────
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`\n🎬 StreamVault backend running on http://localhost:${PORT}`);
    console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔒 Security: Helmet + CORS + Rate Limiting enabled\n`);
  });
}

module.exports = app;

const router = require('express').Router();
const { proxyMp4Stream, proxyHlsManifest, proxyHlsSegment, getStreamUrl } = require('../controllers/streamController');
const { optionalAuth } = require('../middleware/auth');

// Get a secure stream URL for a video (token generated server-side)
router.get('/url/:id', optionalAuth, getStreamUrl);

// MP4 proxy stream endpoint
// Token validated inside controller for performance
router.get('/:encryptedId', proxyMp4Stream);

// HLS manifest endpoint
router.get('/hls/:encryptedId', proxyHlsManifest);

// HLS segment proxy
router.get('/segment/:encryptedId/:encodedSegUrl', proxyHlsSegment);

module.exports = router;

const router = require('express').Router();
const { getAllVideos, searchVideos, getCategories, getVideoBySlug, getRecentVideos, saveProgress } = require('../controllers/videoController');
const { optionalAuth, requireAuth } = require('../middleware/auth');

router.get('/', optionalAuth, getAllVideos);
router.get('/search', searchVideos);
router.get('/categories', getCategories);
router.get('/recent', getRecentVideos);
router.get('/:slug', optionalAuth, getVideoBySlug);
router.put('/progress/:id', requireAuth, saveProgress);

module.exports = router;

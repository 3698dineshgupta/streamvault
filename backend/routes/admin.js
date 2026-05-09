const router = require('express').Router();
const { addVideo, listVideos, deleteVideo, updateVideo, generateSecureLink } = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin);   // All admin routes require admin role

router.get('/videos', listVideos);
router.post('/videos', addVideo);
router.put('/videos/:id', updateVideo);
router.delete('/videos/:id', deleteVideo);
router.post('/videos/:id/generate-link', generateSecureLink);

module.exports = router;

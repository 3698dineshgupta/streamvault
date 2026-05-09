const router = require('express').Router();
const { register, login, getMe, getContinueWatching, adminLogin } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.post('/admin-login', adminLogin);
router.get('/me', requireAuth, getMe);
router.get('/continue-watching', requireAuth, getContinueWatching);

module.exports = router;

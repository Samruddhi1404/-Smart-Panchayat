const express = require('express');
const {
  getUserProfile,
  updateUserProfile,
  changePassword,
  getMyStats,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.route('/profile')
  .get(getUserProfile)
  .put(upload.single('profileImage'), updateUserProfile);

router.post('/change-password', changePassword);
router.get('/me/stats', getMyStats);

module.exports = router;

const express = require('express');
const { submitFeedback, getFeedbackByGrievance } = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getFeedbackByGrievance);
router.post('/', authorize('citizen'), submitFeedback);

module.exports = router;

const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const Grievance = require('../models/Grievance');
const { notifyUser, notifyRole, shortId } = require('../services/notificationService');

const isValidObjectId = (id) => mongoose.isValidObjectId(id);

// @desc    Submit feedback on a resolved grievance
// @route   POST /api/feedback
// @access  Private (Citizen)
exports.submitFeedback = async (req, res) => {
  try {
    const { grievanceId, rating, resolutionAccepted, comments } = req.body;

    if (!isValidObjectId(grievanceId)) {
      return res.status(400).json({ success: false, error: 'Invalid grievance id' });
    }
    const ratingNum = Number(rating);
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ success: false, error: 'Rating must be between 1 and 5' });
    }
    if (typeof resolutionAccepted !== 'boolean') {
      return res.status(400).json({ success: false, error: 'resolutionAccepted (boolean) is required' });
    }

    const grievance = await Grievance.findById(grievanceId);
    if (!grievance) {
      return res.status(404).json({ success: false, error: 'Grievance not found' });
    }
    if (grievance.citizenId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }
    // Feedback only makes sense once the officer has marked it resolved.
    if (grievance.status !== 'Resolved') {
      return res.status(400).json({ success: false, error: 'Feedback can only be submitted on resolved grievances' });
    }

    const feedback = await Feedback.create({
      grievance: grievanceId,
      citizen: req.user.id,
      rating: ratingNum,
      resolutionAccepted,
      comments: comments ? String(comments).trim() : undefined,
    });

    grievance.feedback = feedback._id;

    // Escalation is driven by the explicit accept/reject choice — not the rating.
    if (resolutionAccepted === false) {
      grievance.status = 'Escalated';
      grievance.statusHistory.push({
        status: 'Escalated',
        changedAt: new Date(),
        changedBy: req.user._id,
        remarks: `Citizen marked resolution as not accepted (rating ${ratingNum}/5).${comments ? ' Comments: ' + String(comments).slice(0, 200) : ''}`,
      });
    }

    await grievance.save();

    // Notifications: feedback goes to officer, escalation broadcasts to appellate.
    const ref = shortId(grievance._id);
    if (grievance.assignedTo) {
      notifyUser(grievance.assignedTo, {
        title: resolutionAccepted ? 'Citizen accepted resolution' : 'Citizen rejected resolution',
        message: resolutionAccepted
          ? `Grievance ID ${ref} closed by citizen with ${ratingNum}/5 rating.`
          : `Grievance ID ${ref} has been escalated by the citizen. Rating ${ratingNum}/5.`,
        type: 'feedback',
        relatedGrievance: grievance._id,
      });
    }
    if (!resolutionAccepted) {
      notifyRole('appellate', {
        title: 'New escalation pending review',
        message: `Grievance ID ${ref} has been escalated by the citizen and is awaiting your review.`,
        type: 'escalation',
        relatedGrievance: grievance._id,
      });
    }

    res.status(201).json({ success: true, data: feedback });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Feedback already submitted for this grievance' });
    }
    console.error('[feedback] submit error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get feedback for a single grievance (or null if none yet)
// @route   GET /api/feedback?grievanceId=...
// @access  Private
exports.getFeedbackByGrievance = async (req, res) => {
  try {
    const grievanceId = req.query.grievanceId;
    if (!grievanceId || !isValidObjectId(grievanceId)) {
      return res.status(400).json({ success: false, error: 'Valid grievanceId query param required' });
    }
    const grievance = await Grievance.findById(grievanceId);
    if (!grievance) {
      return res.status(404).json({ success: false, error: 'Grievance not found' });
    }
    // RBAC: citizen sees only own; officer must own the assignment; appellate/admin always.
    if (req.user.role === 'citizen' && grievance.citizenId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }
    if (req.user.role === 'officer' && (!grievance.assignedTo || grievance.assignedTo.toString() !== req.user.id)) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }

    const feedback = await Feedback.findOne({ grievance: grievanceId });
    res.status(200).json({ success: true, data: feedback });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

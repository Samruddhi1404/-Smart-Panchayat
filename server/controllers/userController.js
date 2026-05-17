const bcrypt = require('bcrypt');
const User = require('../models/User');
const cloudinary = require('../config/cloudinary');
const { notifyUser } = require('../services/notificationService');

const sanitize = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  phone: user.phone,
  email: user.email,
  role: user.role,
  panchayatWard: user.panchayatWard,
  profileImage: user.profileImage,
  languagePreference: user.languagePreference,
  address: user.address,
  notificationPreferences: user.notificationPreferences,
});

// Upload a buffer to Cloudinary under the avatars folder.
const uploadAvatarBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'smart_panchayat_avatars', resource_type: 'image' },
      (err, result) => (result ? resolve(result) : reject(err))
    );
    stream.end(buffer);
  });

// @desc    Get my user profile
// @route   GET /api/users/profile
// @access  Private
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    res.status(200).json({ success: true, data: sanitize(user) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Update my profile
// @route   PUT /api/users/profile
// @access  Private (multipart/form-data when profileImage file is included)
exports.updateUserProfile = async (req, res) => {
  try {
    const updateData = {};
    const allowed = ['name', 'email', 'panchayatWard', 'languagePreference', 'address'];
    allowed.forEach((k) => {
      if (req.body[k] !== undefined && req.body[k] !== '') updateData[k] = req.body[k];
    });

    // notificationPreferences may arrive as a JSON string when multipart is used.
    if (req.body.notificationPreferences) {
      let prefs = req.body.notificationPreferences;
      if (typeof prefs === 'string') {
        try { prefs = JSON.parse(prefs); } catch (_) { prefs = null; }
      }
      if (prefs && typeof prefs === 'object') {
        updateData.notificationPreferences = {
          sms: Boolean(prefs.sms),
          email: Boolean(prefs.email),
        };
      }
    }

    // Handle profile image upload.
    if (req.file && req.file.buffer) {
      if (!cloudinary.isConfigured) {
        console.warn('[user] skipping avatar upload (cloudinary not configured)');
      } else {
        try {
          const result = await uploadAvatarBuffer(req.file.buffer);
          updateData.profileImage = result.secure_url;
        } catch (e) {
          console.error('[user] cloudinary avatar upload failed:', e?.message || e);
        }
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    res.status(200).json({ success: true, data: sanitize(user) });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Change my password
// @route   POST /api/users/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Both currentPassword and newPassword are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, error: 'New password must be at least 6 characters long' });
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    const matches = await user.matchPassword(currentPassword);
    if (!matches) return res.status(401).json({ success: false, error: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save(); // pre-save hook hashes it

    // Drop a security-audit notification so the user can see in the bell that
    // their password was changed — useful if it wasn't them.
    notifyUser(user._id, {
      title: 'Password updated',
      message: 'Your password was changed successfully. If this was not you, contact support immediately.',
      type: 'general',
    });

    res.status(200).json({ success: true });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get role-aware grievance statistics for the current user
// @route   GET /api/users/me/stats
// @access  Private
exports.getMyStats = async (req, res) => {
  // Implemented in grievanceController — but exposed here as a convenience proxy.
  // Re-implement inline to avoid circular requires.
  try {
    const Grievance = require('../models/Grievance');
    const scope = {};
    if (req.user.role === 'citizen') scope.citizenId = req.user._id;
    else if (req.user.role === 'officer') scope.assignedTo = req.user._id;
    else if (req.user.role === 'appellate') scope.status = 'Escalated';

    const [total, pending, inProgress, resolved, escalated] = await Promise.all([
      Grievance.countDocuments(scope),
      Grievance.countDocuments({ ...scope, status: 'Pending' }),
      Grievance.countDocuments({ ...scope, status: 'In Progress' }),
      Grievance.countDocuments({ ...scope, status: 'Resolved' }),
      Grievance.countDocuments({ ...scope, status: 'Escalated' }),
    ]);

    res.status(200).json({ success: true, data: { total, pending, inProgress, resolved, escalated } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


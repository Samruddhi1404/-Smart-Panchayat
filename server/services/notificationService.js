const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendSMS } = require('./smsService');

// Fire-and-forget: a failed notification must never block the underlying
// business operation (creating a grievance, submitting feedback, etc.).
// We always swallow errors here and log them.
const swallow = (promise) =>
    promise.catch((err) => console.error('[notification] write failed:', err?.message || err));

/**
 * Create one notification for one user.
 * @param {string} userId
 * @param {{title:string, message:string, type?:string, relatedGrievance?:string}} payload
 */
exports.notifyUser = (userId, payload) => {
    if (!userId) return Promise.resolve(null);
    return swallow(
        Notification.create({
            user: userId,
            title: payload.title,
            message: payload.message,
            type: payload.type || 'general',
            relatedGrievance: payload.relatedGrievance,
        })
    );
};

/**
 * Create one notification for every user matching the given role.
 * Use for broadcasts (e.g. notify all appellate officers of a new escalation).
 */
exports.notifyRole = async (role, payload) => {
    try {
        const users = await User.find({ role }).select('_id');
        return Promise.all(
            users.map((u) =>
                swallow(
                    Notification.create({
                        user: u._id,
                        title: payload.title,
                        message: payload.message,
                        type: payload.type || 'general',
                        relatedGrievance: payload.relatedGrievance,
                    })
                )
            )
        );
    } catch (err) {
        console.error('[notification] notifyRole failed:', err?.message || err);
        return [];
    }
};

/**
 * Build a short grievance reference for use inside notification messages.
 */
exports.shortId = (id) => (id ? String(id).slice(-6).toUpperCase() : '—');

/**
 * Send an SMS to a user, but only if their notificationPreferences.sms is on.
 * Pass a User document (preferred), or a userId, or a raw phone+pref pair.
 * Never throws; logs and returns false on failure.
 */
exports.sendSmsToUser = async (userOrId, message) => {
  try {
    let user = userOrId;
    if (!user || typeof user === 'string' || (user && user._bsontype === 'ObjectId')) {
      user = await User.findById(userOrId).select('phone notificationPreferences');
    }
    if (!user) return false;
    if (user.notificationPreferences && user.notificationPreferences.sms === false) {
      console.log(`[sms] skipped — user ${user._id} opted out of SMS`);
      return false;
    }
    return await sendSMS(user.phone, message);
  } catch (err) {
    console.error('[sms] sendSmsToUser failed:', err.message);
    return false;
  }
};

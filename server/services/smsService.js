// Twilio-backed SMS service. Falls back to a logging stub when credentials
// aren't set, so dev environments keep working without any provider account.

const REQUIRED_ENV = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'];
const isConfigured = REQUIRED_ENV.every((k) => process.env[k] && process.env[k].trim().length > 0);

let client = null;
if (isConfigured) {
  try {
    const twilio = require('twilio');
    client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    console.log('[sms] Twilio configured. Real SMS will be sent.');
  } catch (err) {
    console.error('[sms] Failed to init Twilio client:', err.message);
    client = null;
  }
} else {
  console.warn(
    '[sms] TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_PHONE_NUMBER not set. ' +
    'SMS will be logged to console only — set them in server/.env to enable real delivery.'
  );
}

// Normalize phone numbers into E.164 (Twilio's required format).
//  - Already-prefixed +CCNNNNN → returned as is
//  - 10-digit Indian numbers   → prefix with +91
//  - Anything else             → returned as best-effort; Twilio will reject if invalid
const normalizePhone = (raw) => {
  if (!raw) return null;
  const stripped = String(raw).trim().replace(/[^0-9+]/g, '');
  if (stripped.startsWith('+')) return stripped;
  if (/^[6-9]\d{9}$/.test(stripped)) return `+91${stripped}`; // Indian mobile
  if (stripped.length === 12 && stripped.startsWith('91')) return `+${stripped}`;
  // Fall through — Twilio will tell us if the number is unusable.
  return stripped.length > 0 ? `+${stripped}` : null;
};

/**
 * Send an SMS. Never throws — returns true on success, false otherwise.
 * Failures are logged but never propagate to the caller's business logic.
 * @param {string} to       Phone number (any format; normalized to E.164)
 * @param {string} message  SMS body (160 chars stays in 1 segment)
 * @returns {Promise<boolean>}
 */
const sendSMS = async (to, message) => {
  const target = normalizePhone(to);

  if (!target) {
    console.warn(`[sms] dropping message — no phone number (to=${to})`);
    return false;
  }

  if (!client) {
    console.log(`\n=== [SMS STUB] to=${target} ===\n${message}\n===============================\n`);
    return true;
  }

  try {
    const result = await client.messages.create({
      to: target,
      from: process.env.TWILIO_PHONE_NUMBER,
      body: message,
    });
    console.log(`[sms] sent to ${target} sid=${result.sid}`);
    return true;
  } catch (err) {
    // Common Twilio errors:
    //   21211 — invalid 'To' number
    //   21408 — permission to send to this region not enabled (trial accounts)
    //   21610 — recipient has opted out
    //   20003 — auth failed (bad SID/token)
    console.error(`[sms] failed to send to ${target}: ${err.code || ''} ${err.message}`);
    return false;
  }
};

module.exports = { sendSMS, isConfigured };

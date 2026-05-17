const cloudinary = require('cloudinary').v2;

const isConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
} else {
  // Don't crash on startup — image upload simply becomes a no-op. The grievance
  // controller checks `cloudinary.isConfigured` before attempting uploads.
  console.warn(
    '[cloudinary] CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET not set. ' +
    'Image uploads will be skipped. Grievances will still be created without media.'
  );
}

cloudinary.isConfigured = isConfigured;

module.exports = cloudinary;

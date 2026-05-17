const multer = require('multer');

// In-memory storage so the route handler can stream the buffer to Cloudinary.
const storage = multer.memoryStorage();

const baseUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per file
  },
});

// Multer throws MulterError with codes like LIMIT_FILE_SIZE / LIMIT_UNEXPECTED_FILE
// when client uploads violate limits. Without intervention these bubble up to the
// default Express error handler and become 500s — which makes clients think the
// server crashed when it was actually their bad request.
//
// This wrapper catches the MulterError, maps the code to a friendly message,
// and returns a 400 instead.
const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: 'Each file must be 5 MB or smaller.',
  LIMIT_UNEXPECTED_FILE: 'Too many files or unexpected field name.',
  LIMIT_FILE_COUNT: 'Too many files uploaded.',
  LIMIT_PART_COUNT: 'Too many parts in the form.',
  LIMIT_FIELD_KEY: 'A form field name is too long.',
  LIMIT_FIELD_VALUE: 'A form field value is too long.',
  LIMIT_FIELD_COUNT: 'Too many form fields.',
};

const wrapWithErrorHandling = (middleware) => (req, res, next) => {
  middleware(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const message = MULTER_MESSAGES[err.code] || err.message || 'File upload error';
      return res.status(400).json({ success: false, error: message, code: err.code });
    }
    // Non-multer errors are real server errors — let them through.
    return next(err);
  });
};

// Exposed methods mirror multer's API but with error wrapping baked in.
module.exports = {
  single: (field) => wrapWithErrorHandling(baseUpload.single(field)),
  array: (field, maxCount) => wrapWithErrorHandling(baseUpload.array(field, maxCount)),
  fields: (fields) => wrapWithErrorHandling(baseUpload.fields(fields)),
  none: () => wrapWithErrorHandling(baseUpload.none()),
};

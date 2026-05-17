const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  grievance: {
    type: mongoose.Schema.ObjectId,
    ref: 'Grievance',
    required: true,
    unique: true,
  },
  citizen: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true,
  },
  rating: {
    type: Number,
    required: [true, 'Please provide a rating'],
    min: 1,
    max: 5,
  },
  // Source of truth for escalation. Rating alone never triggers escalation —
  // the citizen must explicitly mark the resolution as not accepted.
  resolutionAccepted: {
    type: Boolean,
    required: true,
  },
  comments: {
    type: String,
  },
}, { timestamps: true });

module.exports = mongoose.model('Feedback', feedbackSchema);

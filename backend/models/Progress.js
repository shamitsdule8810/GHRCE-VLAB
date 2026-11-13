const mongoose = require('mongoose');

// Tracks a single student's attempt at a single experiment.
// experimentSlug = the frontend route path (e.g. "/experiment/electronics/dsp/dft")
// since experiment pages are static and don't have a DB _id of their own.
const progressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  experimentSlug: {
    type: String,
    required: true
  },
  experimentName: {
    type: String,
    default: ''
  },
  pretestScore: {
    type: Number,
    default: null
  },
  pretestTotal: {
    type: Number,
    default: null
  },
  posttestScore: {
    type: Number,
    default: null
  },
  posttestTotal: {
    type: Number,
    default: null
  },
  completed: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date
  }
}, { timestamps: true });

// One progress record per student per experiment
progressSchema.index({ userId: 1, experimentSlug: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);

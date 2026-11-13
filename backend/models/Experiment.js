const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  question: String,
  options: [String],
  correct: Number
});

const experimentSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  name:         { type: String, required: true },
  order:        { type: Number, default: 0 },
  path:         { type: String, required: true },
  aim:          { type: String, required: true },
  apparatus:    [String],
  theory:       { type: String, required: true },
  procedure:    [String],
  simulation: {
    type:   { type: String },
    config: { type: mongoose.Schema.Types.Mixed }
  },
  pretest:      [questionSchema],
  posttest:     [questionSchema],
  references:   [String],
  contributors: [String]
}, { timestamps: true });

module.exports = mongoose.model('Experiment', experimentSchema);
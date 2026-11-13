const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  branch: { type: String, required: true },
  name: { type: String, required: true },
  code: { type: String, required: true },
  description: { type: String, required: true },
  icon: { type: String, default: '⚡' },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Subject', subjectSchema);
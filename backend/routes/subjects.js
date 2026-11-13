const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const Experiment = require('../models/Experiment');

// Get all subjects by branch
router.get('/branch/:branch', async (req, res) => {
  try {
    const subjects = await Subject.find({ branch: req.params.branch }).sort('order');
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single subject
router.get('/:id', async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    res.json(subject);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get experiments by subject
router.get('/:id/experiments', async (req, res) => {
  try {
    const experiments = await Experiment.find({ subjectId: req.params.id }).sort('order');
    res.json(experiments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
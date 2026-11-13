const express = require('express');
const router = express.Router();
const Experiment = require('../models/Experiment');

// Get single experiment
router.get('/:id', async (req, res) => {
  try {
    const exp = await Experiment.findById(req.params.id).populate('subjectId');
    if (!exp) return res.status(404).json({ message: 'Experiment not found' });
    res.json(exp);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
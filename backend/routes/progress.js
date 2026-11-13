const express = require('express');
const router = express.Router();
const Progress = require('../models/Progress');
const { verifyToken } = require('../middleware/auth');

// Get all progress records for the logged-in student
router.get('/', verifyToken, async (req, res) => {
  try {
    const records = await Progress.find({ userId: req.user.id }).sort('-updatedAt');
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Save / update pretest score for an experiment
router.post('/pretest', verifyToken, async (req, res) => {
  try {
    const { experimentSlug, experimentName, score, total } = req.body;
    if (!experimentSlug) {
      return res.status(400).json({ message: 'experimentSlug is required' });
    }

    const record = await Progress.findOneAndUpdate(
      { userId: req.user.id, experimentSlug },
      { experimentName, pretestScore: score, pretestTotal: total },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Save / update posttest score for an experiment — marks it completed
router.post('/posttest', verifyToken, async (req, res) => {
  try {
    const { experimentSlug, experimentName, score, total } = req.body;
    if (!experimentSlug) {
      return res.status(400).json({ message: 'experimentSlug is required' });
    }

    const record = await Progress.findOneAndUpdate(
      { userId: req.user.id, experimentSlug },
      {
        experimentName,
        posttestScore: score,
        posttestTotal: total,
        completed: true,
        completedAt: new Date()
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

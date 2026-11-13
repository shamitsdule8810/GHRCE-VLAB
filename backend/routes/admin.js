const express = require('express');
const router  = express.Router();
const User       = require('../models/User');
const Subject    = require('../models/Subject');
const Experiment = require('../models/Experiment');
const { verifyToken, adminOnly } = require('../middleware/auth');

// All admin routes protected
router.use(verifyToken, adminOnly);

// ── Stats ──────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [users, subjects, experiments] = await Promise.all([
      User.countDocuments(),
      Subject.countDocuments(),
      Experiment.countDocuments()
    ]);
    res.json({ users, subjects, experiments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Users ──────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password').sort('-createdAt');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Subjects ───────────────────────────
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await Subject.find().sort('order');
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/subjects', async (req, res) => {
  try {
    const subject = new Subject(req.body);
    await subject.save();
    res.json({ message: '✅ Subject added!', subject });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/subjects/:id', async (req, res) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: '✅ Subject updated!', subject });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/subjects/:id', async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    await Experiment.deleteMany({ subjectId: req.params.id });
    res.json({ message: '✅ Subject deleted!' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Experiments ────────────────────────
router.get('/experiments', async (req, res) => {
  try {
    const experiments = await Experiment.find().populate('subjectId', 'name code').sort('order');
    res.json(experiments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/experiments', async (req, res) => {
  try {
    const exp = new Experiment(req.body);
    await exp.save();
    res.json({ message: '✅ Experiment added!', exp });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/experiments/:id', async (req, res) => {
  try {
    const exp = await Experiment.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: '✅ Experiment updated!', exp });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/experiments/:id', async (req, res) => {
  try {
    await Experiment.findByIdAndDelete(req.params.id);
    res.json({ message: '✅ Experiment deleted!' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
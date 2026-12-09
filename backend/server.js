
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const subjectRoutes = require('./routes/subjects');
const experimentRoutes = require('./routes/experiments');
const adminRoutes = require('./routes/admin');
const progressRoutes = require('./routes/progress');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/experiments', experimentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/progress', progressRoutes);

// Health check
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Virtual Lab GHRCE Server Running!',
    status: 'OK'
  });
});

// Server configuration
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected!');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('MongoDB Connection Error:', err.message);
    process.exit(1);
  });

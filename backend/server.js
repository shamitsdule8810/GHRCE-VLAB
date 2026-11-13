const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes       = require('./routes/auth');
const subjectRoutes    = require('./routes/subjects');
const experimentRoutes = require('./routes/experiments');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth',        authRoutes);
app.use('/api/subjects',    subjectRoutes);
app.use('/api/experiments', experimentRoutes);

const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);

const progressRoutes = require('./routes/progress');
app.use('/api/progress', progressRoutes);

app.get('/', (req, res) => res.json({ message: '🎉 Virtual Lab GHRCE Server Running!' }));

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Connected!');
    app.listen(process.env.PORT, () => {
      console.log(`🚀 Server running on port ${process.env.PORT}`);
    });
  })
  .catch(err => console.log('❌ MongoDB Error:', err.message));
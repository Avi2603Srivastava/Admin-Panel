require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',            require('./routes/authRoutes'));
app.use('/api/menu',            require('./routes/menu'));
app.use('/api/pages',           require('./routes/page.js'));
app.use('/api/image-gallery',   require('./routes/imageGallery'));




app.use('/api/video-gallery',   require('./routes/videoGallery.js'));
app.use('/api/fb-gallery',      require('./routes/fbGallery'));
app.use('/api/popups',          require('./routes/popUp.js'));
app.use('/api/attachments',     require('./routes/attachement.js'));
app.use('/api/recent-activity', require('./routes/recentActivity'));
app.use('/api/sliders',         require('./routes/slider.js'));
app.use('/api/news',            require('./routes/news'));
app.use('/api/dashboard',       require('./routes/dashboard'));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date() }));

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal Server Error' });
});

// ─── DB + Listen ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
mongoose
  .connect("mongodb://127.0.0.1:27017/adminpanel")
  .then(() => {
    console.log('✅  MongoDB connected');
    app.listen(PORT, () => console.log(`🚀  Server running on http://localhost:${PORT}`));
  })
  .catch((err) => { console.error('❌  MongoDB connection error:', err); process.exit(1); });
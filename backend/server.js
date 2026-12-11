
const dns = require("dns");

// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// dns.setServers(["8.8.8.8", "1.1.1.1"]);
if (process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const { getEmailConfigStatus } = require('./utils/sendEmail');

const app = express();
app.set('trust proxy', 1);

// ─── Middleware ───────────────────────────────────────────────────────────────
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) return callback(null, true);
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);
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
app.use('/api/media',           require('./routes/attachement.js'));
app.use('/api/recent-activity', require('./routes/recentActivity'));
app.use('/api/sliders',         require('./routes/slider.js'));
app.use('/api/news',            require('./routes/news'));
app.use('/api/dashboard',       require('./routes/dashboard'));
app.use('/api/seo',             require('./routes/seo'));
app.use('/api/contacts',        require('./routes/contacts'));
app.use('/api/settings',        require('./routes/settings'));
app.use('/api/admins',          require('./routes/admins'));

// ─── Health check ─────────────────────────────────────────────────────────────
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date() }));
app.get('/api/health', (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(isDbConnected ? 200 : 503).json({
    status: isDbConnected ? 'OK' : 'DEGRADED',
    database: isDbConnected ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ─── Global error handler ─────────────────────────────────────────────────────
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// app.use((err, req, res, next) => {
//   console.error(err.stack);
//   res.status(err.status || 500).json({ success: false, message: err.message || 'Internal Server Error' });
// });
app.use((err, req, res, next) => {
  console.error(err.stack || err.message);
  if (err.name === 'MulterError' || (err.message && (err.message.includes('Invalid image type') || err.message.includes('Unsupported or unsafe file type')))) {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err.message === 'CORS origin not allowed') {
    return res.status(403).json({ success: false, message: 'Origin not allowed by CORS' });
  }
  const status = err.status || 500;
  const safeMessage =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';
  res.status(status).json({ success: false, message: safeMessage });
});

// ─── DB + Listen ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

// Validate critical startup configuration without exposing secret values
if (isProduction && !process.env.MONGODB_URI) {
  console.error('❌  Fatal: MONGODB_URI is required when NODE_ENV=production');
  process.exit(1);
}
if (isProduction && !process.env.JWT_SECRET) {
  console.error('❌  Fatal: JWT_SECRET is required when NODE_ENV=production');
  process.exit(1);
}
if (isProduction && !process.env.FRONTEND_URL) {
  console.warn('⚠️  Warning: FRONTEND_URL is not set in production; CORS defaults to http://localhost:3000');
}
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  console.warn('⚠️  Warning: Cloudinary environment variables are incomplete; media uploads will fail');
}
const emailStatus = getEmailConfigStatus();
if (!emailStatus.hasLibrary || !emailStatus.hasCredentials) {
  console.warn(
    `⚠️  Warning: Email transport not ready (nodemailer=${emailStatus.hasLibrary}, credentials=${emailStatus.hasCredentials})`
  );
}

// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// mongoose
//   .connect("mongodb://127.0.0.1:27017/adminpanel")
//   // .connect(process.env.MONGODB_URI)
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/adminpanel';

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅  MongoDB connected');
    const server = app.listen(PORT, () => {
      console.log(`🚀  Server listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    });
    server.on('error', (err) => {
      console.error('❌  HTTP server startup error:', err.message);
      process.exit(1);
    });
  })
  .catch((err) => {
    console.error('❌  MongoDB connection error:', err.message);
    process.exit(1);
  });

process.on('unhandledRejection', (err) => {
  console.error('❌  Unhandled promise rejection:', err?.message || err);
});


  
 
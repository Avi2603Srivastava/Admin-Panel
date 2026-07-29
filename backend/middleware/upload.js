// const multer = require('multer');
// const path = require('path');
// const { v4: uuidv4 } = require('uuid');

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
//   filename:    (req, file, cb) => {
//     const ext = path.extname(file.originalname);
//     cb(null, `${uuidv4()}${ext}`);
//   },
// });

// const fileFilter = (allowed) => (req, file, cb) => {
//   if (allowed.includes(file.mimetype)) cb(null, true);
//   else cb(new Error(`File type not allowed. Allowed: ${allowed.join(', ')}`), false);
// };

// const imageUpload = multer({
//   storage,
//   limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
//   fileFilter: fileFilter(['image/jpeg', 'image/png', 'image/gif', 'image/webp','image/svg+xml']),
// });

// const fileUpload = multer({
//   storage,
//   limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
// });

// module.exports = { imageUpload, fileUpload };



const multer = require("multer");

// ======================================================
// MEMORY STORAGE
// ======================================================
// File server ke local uploads folder mein save nahi hogi.
// File temporary RAM (buffer) mein rahegi.
// Uske baad Cloudinary par upload hogi.

const storage = multer.memoryStorage();


// ======================================================
// IMAGE UPLOAD
// ======================================================

const imageUpload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "image/svg+xml",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Invalid image type. Allowed: JPG, PNG, GIF, WEBP, SVG"
        ),
        false
      );
    }
  },
});


// ======================================================
// GENERAL FILE UPLOAD
// ======================================================

const fileUpload = multer({
  storage,

  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB
  },
});


module.exports = {
  imageUpload,
  fileUpload,
};
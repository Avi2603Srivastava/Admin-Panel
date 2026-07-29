const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ─── Admin User ───────────────────────────────────────────────────────────────
const adminSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
  },
  lastName: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["superadmin", "admin"],
    default: "admin",
  },
});

adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
adminSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// ─── Menu ─────────────────────────────────────────────────────────────────────
const menuSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Menu",
      default: null,
    },

    sequence: {
      type: Number,
      default: 0,
    },

    customUrl: {
      type: String,
      trim: true,
      default: "",
    },

    link: {
      type: String,
      trim: true,
      default: "",
    },

    isActive: {
      type: Boolean,
      required: true
    },

    isPublish: {
      type: Boolean,

      required: true

    },
  },
  {
    timestamps: true,
  }
);

// ─── Page ─────────────────────────────────────────────────────────────────────
const pageSchema = new mongoose.Schema(
  {
    // Main fields
    pageHeading: {
      type: String,
      required: true,
      trim: true,
    },

    pageTitle: {
      type: String,
      required: true,
      trim: true,
    },

    // URL
    customUrl: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    // SEO
    metaKeywords: {
      type: String,
      default: "",
    },

    metaDescriptions: {
      type: String,
      default: "",
    },

    // Editor Content
    pageBody: {
      type: String,
      default: "",
    },

    // Menu Reference
    menu: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Menu",
      default: null,
    },

    // Optional Link
    link: {
      type: String,
      default: "",
    },

    // Image
    featuredImage: {
      type: String,
      default: "",
    },

    // Status
    isActive: {
      type: Boolean,
      default: true,
    },

    isPublish: {
      type: Boolean,
      default: false,
    },

  },
  {
    timestamps: true,
  }

);


// ─── Image Gallery ────────────────────────────────────────────────────────────
const imageGallerySchema = new mongoose.Schema({
  title: { type: String, required: true },
  imageUrl: { type: String, required: true },
  category: { type: String, default: 'General' },
  caption: { type: String },
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
}, { timestamps: true });

// ─── Video Gallery ────────────────────────────────────────────────────────────
const videoGallerySchema = new mongoose.Schema({
  title: { type: String, required: true },
  videoUrl: { type: String, required: true }, // YouTube / Vimeo / direct
  thumbnail: { type: String },
  category: { type: String, default: 'General' },
  description: { type: String },
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
}, { timestamps: true });

// ─── FB Gallery ───────────────────────────────────────────────────────────────
const fbGallerySchema = new mongoose.Schema({
  title: { type: String, required: true },
  fbUrl: { type: String, required: true },
  embedCode: { type: String },
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
}, { timestamps: true });

// ─── Popup ────────────────────────────────────────────────────────────────────
const popupSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String },
  imageUrl: { type: String },
  linkUrl: { type: String },
  startDate: { type: Date },
  endDate: { type: Date },
  isActive: { type: Boolean, default: true },
  showOnce: { type: Boolean, default: false },
  position: { type: String, enum: ['center', 'top', 'bottom'], default: 'center' },
}, { timestamps: true });

// ─── Attachment ───────────────────────────────────────────────────────────────
const attachmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  fileUrl: { type: String, required: true },
  fileType: { type: String },
  fileSize: { type: Number },
  category: { type: String, default: 'General' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// ─── Recent Activity ──────────────────────────────────────────────────────────
const recentActivitySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  imageUrl: { type: String },
  date: { type: Date, default: Date.now },
  category: { type: String, default: 'General' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// ─── Slider ───────────────────────────────────────────────────────────────────
// const sliderSchema = new mongoose.Schema(
//   {
//     name: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     image: {
//       type: String,
//       required: true,
//     },

//     link: {
//       type: String,
//       default: "",
//       trim: true,
//     },

//     description: {
//       type: String,
//       default: "",
//     },

//     sequence: {
//       type: Number,
//       default: 0,
//     },

//     isActive: {
//       type: Boolean,
//       default: true,
//     },

//     isPublish: {
//       type: Boolean,
//       default: false,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

const sliderSchema = new mongoose.Schema(
  {
    title: {
      type: String,
    },

    image: {
      type: String,
      default: null,
    },

    imagePublicId: {
      type: String,
      default: null,
    },

    order: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },

  {
    timestamps: true,
  }
);

// ─── News ─────────────────────────────────────────────────────────────────────
const newsSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  content: { type: String, default: '' },
  excerpt: { type: String },
  imageUrl: { type: String },
  category: { type: String, default: 'General' },
  tags: [{ type: String }],
  publishedAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = {
  Admin: mongoose.model('Admin', adminSchema),
  Menu: mongoose.model('Menu', menuSchema),
  Page: mongoose.model('Page', pageSchema),
  ImageGallery: mongoose.model('ImageGallery', imageGallerySchema),
  VideoGallery: mongoose.model('VideoGallery', videoGallerySchema),
  FbGallery: mongoose.model('FbGallery', fbGallerySchema),
  Popup: mongoose.model('Popup', popupSchema),
  Attachment: mongoose.model('Attachment', attachmentSchema),
  RecentActivity: mongoose.model('RecentActivity', recentActivitySchema),
  Slider: mongoose.model('Slider', sliderSchema),
  News: mongoose.model('News', newsSchema),
};
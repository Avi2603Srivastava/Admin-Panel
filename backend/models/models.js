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
  // OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
  // role: {
  //   type: String,
  //   enum: ["superadmin", "admin"],
  //   default: "admin",
  // },
  role: {
    type: String,
    enum: ["superadmin", "admin", "editor", "viewer"],
    default: "admin",
  },
  phone: {
    type: String,
    default: "",
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  permissions: {
    type: [String],
    default: undefined,
  },
  lastLogin: {
    type: Date,
    default: null,
  },
  profileImage: {
    type: String,
    default: "",
  },
  profileImagePublicId: {
    type: String,
    default: "",
  },
  resetPasswordToken: {
    type: String,
    default: null,
  },
  resetPasswordExpires: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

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
    metaTitle: {
      type: String,
      default: "",
    },

    metaKeywords: {
      type: String,
      default: "",
    },

    metaDescriptions: {
      type: String,
      default: "",
    },

    ogTitle: {
      type: String,
      default: "",
    },

    ogDescription: {
      type: String,
      default: "",
    },

    ogImage: {
      type: String,
      default: "",
    },

    canonicalUrl: {
      type: String,
      default: "",
    },

    noIndex: {
      type: Boolean,
      default: false,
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
  isPublish: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
}, { timestamps: true });

// ─── Video Gallery ────────────────────────────────────────────────────────────
const videoGallerySchema = new mongoose.Schema({
  title: { type: String, required: true },
  videoUrl: { type: String, required: true }, // YouTube / Vimeo / direct
  thumbnail: { type: String },
  category: { type: String, default: 'General' },
  description: { type: String },
  date: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  isPublish: { type: Boolean, default: false },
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
  name: { type: String, default: '' },
  content: { type: String },
  description: { type: String, default: '' },
  imageUrl: { type: String },
  linkUrl: { type: String },
  webUrl: { type: String, default: '' },
  sequence: { type: Number, default: 0 },
  startDate: { type: Date },
  endDate: { type: Date },
  isActive: { type: Boolean, default: true },
  isPublish: { type: Boolean, default: false },
  showOnce: { type: Boolean, default: false },
  position: { type: String, enum: ['center', 'top', 'bottom'], default: 'center' },
}, { timestamps: true });

// ─── Attachment / Media Library ───────────────────────────────────────────────
const attachmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  fileUrl: { type: String, required: true },
  publicId: { type: String, default: '' },
  resourceType: { type: String, enum: ['image', 'video', 'raw', 'other'], default: 'image' },
  fileType: { type: String, default: '' },
  fileSize: { type: Number, default: 0 },
  format: { type: String, default: '' },
  width: { type: Number, default: null },
  height: { type: Number, default: null },
  category: { type: String, default: 'General' },
  folder: { type: String, default: 'general' },
  altText: { type: String, default: '' },
  tags: [{ type: String }],
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// ─── Recent Activity / Activity Logs ──────────────────────────────────────────
const recentActivitySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  module: { type: String, default: '' },
  action: { type: String, default: 'info' },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  adminName: { type: String, default: '' },
  adminEmail: { type: String, default: '' },
  targetId: { type: String, default: '' },
  targetType: { type: String, default: '' },
  ipAddress: { type: String, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: null },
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

    name: {
      type: String,
      trim: true,
      default: "",
    },

    image: {
      type: String,
      default: null,
    },

    imagePublicId: {
      type: String,
      default: null,
    },

    link: {
      type: String,
      default: "",
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    order: {
      type: Number,
      default: 0,
    },

    sequence: {
      type: Number,
      default: 0,
    },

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
  metaTitle: { type: String, default: '' },
  metaDescription: { type: String, default: '' },
  metaKeywords: { type: String, default: '' },
  ogImage: { type: String, default: '' },
  canonicalUrl: { type: String, default: '' },
  noIndex: { type: Boolean, default: false },
}, { timestamps: true });

// ─── Contact Inquiries ────────────────────────────────────────────────────────
const contactSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, default: '', trim: true },
  subject: { type: String, default: 'General Inquiry', trim: true },
  message: { type: String, required: true, trim: true },
  source: { type: String, default: 'website', trim: true },
  status: {
    type: String,
    enum: ['new', 'in_progress', 'resolved', 'archived'],
    default: 'new',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  notes: { type: String, default: '' },
  replyMessage: { type: String, default: '' },
  repliedAt: { type: Date, default: null },
  repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// ─── Website Settings (Singleton) ─────────────────────────────────────────────
const websiteSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  siteName: { type: String, default: 'CMS Pro Website' },
  tagline: { type: String, default: '' },
  logoUrl: { type: String, default: '' },
  logoPublicId: { type: String, default: '' },
  faviconUrl: { type: String, default: '' },
  faviconPublicId: { type: String, default: '' },
  contactEmail: { type: String, default: '' },
  supportEmail: { type: String, default: '' },
  phone: { type: String, default: '' },
  alternatePhone: { type: String, default: '' },
  address: { type: String, default: '' },
  googleMapsUrl: { type: String, default: '' },
  socialLinks: {
    facebook: { type: String, default: '' },
    twitter: { type: String, default: '' },
    instagram: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    youtube: { type: String, default: '' },
    whatsapp: { type: String, default: '' },
  },
  footerText: { type: String, default: '' },
  copyrightText: { type: String, default: '' },
  maintenanceMode: { type: Boolean, default: false },
  maintenanceMessage: {
    type: String,
    default: 'We are currently undergoing scheduled maintenance. Please check back soon.',
  },
  headerScripts: { type: String, default: '' },
  footerScripts: { type: String, default: '' },
  analyticsId: { type: String, default: '' },
  seo: {
    defaultMetaTitle: { type: String, default: '' },
    titleSeparator: { type: String, default: ' | ' },
    defaultMetaDescription: { type: String, default: '' },
    defaultMetaKeywords: { type: String, default: '' },
    defaultOgImage: { type: String, default: '' },
    canonicalBaseUrl: { type: String, default: '' },
    robotsTxt: { type: String, default: 'User-agent: *\nAllow: /' },
    googleSiteVerification: { type: String, default: '' },
  },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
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
  Contact: mongoose.model('Contact', contactSchema),
  WebsiteSettings: mongoose.model('WebsiteSettings', websiteSettingsSchema),
};
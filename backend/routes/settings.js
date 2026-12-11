const router = require('express').Router();
const { WebsiteSettings } = require('../models/models');
const { protect, requirePermission } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinaryUpload');
const { logActivity } = require('../utils/activityLogger');

async function getOrCreateSettings() {
  let settings = await WebsiteSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await WebsiteSettings.create({ key: 'default' });
  }
  return settings;
}

// PUBLIC GET /api/settings/public  – safe public website configuration
router.get('/public', async (req, res) => {
  try {
    const s = await getOrCreateSettings();
    res.json({
      success: true,
      data: {
        siteName: s.siteName,
        tagline: s.tagline,
        logoUrl: s.logoUrl,
        faviconUrl: s.faviconUrl,
        contactEmail: s.contactEmail,
        supportEmail: s.supportEmail,
        phone: s.phone,
        alternatePhone: s.alternatePhone,
        address: s.address,
        googleMapsUrl: s.googleMapsUrl,
        socialLinks: s.socialLinks,
        footerText: s.footerText,
        copyrightText: s.copyrightText,
        maintenanceMode: s.maintenanceMode,
        maintenanceMessage: s.maintenanceMessage,
        seo: s.seo,
      },
    });
  } catch (err) {
    console.error('Settings error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.use(protect, requirePermission('settings'));

// GET /api/settings
router.get('/', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ success: true, data: settings });
  } catch (err) {
    console.error('Settings error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/settings
router.put('/', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();

    const scalarFields = [
      'siteName',
      'tagline',
      'logoUrl',
      'faviconUrl',
      'contactEmail',
      'supportEmail',
      'phone',
      'alternatePhone',
      'address',
      'googleMapsUrl',
      'footerText',
      'copyrightText',
      'maintenanceMode',
      'maintenanceMessage',
      'headerScripts',
      'footerScripts',
      'analyticsId',
    ];

    for (const field of scalarFields) {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    }

    if (req.body.socialLinks && typeof req.body.socialLinks === 'object') {
      settings.socialLinks = {
        ...settings.socialLinks?.toObject?.(),
        ...req.body.socialLinks,
      };
    }

    if (req.body.seo && typeof req.body.seo === 'object') {
      settings.seo = {
        ...settings.seo?.toObject?.(),
        ...req.body.seo,
      };
    }

    settings.updatedBy = req.user?._id || null;
    await settings.save();

    await logActivity(req, {
      title: 'Updated Website Settings',
      description: `Saved configuration for '${settings.siteName}'`,
      module: 'Settings',
      action: 'update',
      targetId: settings._id,
    });

    res.json({ success: true, data: settings });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/settings/upload-asset  – upload logo / favicon / defaultOgImage to Cloudinary
router.post('/upload-asset', imageUpload.single('file'), async (req, res) => {
  try {
    const field = req.body.field || 'logo';
    if (!['logo', 'favicon', 'defaultOgImage'].includes(field)) {
      return res.status(400).json({ success: false, message: 'Invalid asset field' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image file is required' });
    }

    const settings = await getOrCreateSettings();
    const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/branding', 'image');

    if (field === 'logo') {
      if (settings.logoPublicId) {
        await deleteFromCloudinary(settings.logoPublicId, 'image').catch(() => {});
      }
      settings.logoUrl = result.secure_url;
      settings.logoPublicId = result.public_id || '';
    } else if (field === 'favicon') {
      if (settings.faviconPublicId) {
        await deleteFromCloudinary(settings.faviconPublicId, 'image').catch(() => {});
      }
      settings.faviconUrl = result.secure_url;
      settings.faviconPublicId = result.public_id || '';
    } else if (field === 'defaultOgImage') {
      settings.seo = settings.seo || {};
      settings.seo.defaultOgImage = result.secure_url;
    }

    settings.updatedBy = req.user?._id || null;
    await settings.save();

    await logActivity(req, {
      title: `Uploaded website ${field}`,
      description: 'Updated branding asset on Cloudinary',
      module: 'Settings',
      action: 'upload',
      targetId: settings._id,
    });

    res.json({ success: true, data: settings, url: result.secure_url });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;

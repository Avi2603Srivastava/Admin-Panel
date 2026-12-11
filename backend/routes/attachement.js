// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
const router = require('express').Router();
const { Attachment } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(Attachment);
const { protect } = require('../middleware/auth');
const { fileUpload } = require('../middleware/upload');

router.use(protect);
router.get('/',   crud.getAll);
router.get('/:id', crud.getOne);
router.post('/', fileUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'File is required' });
    req.body.fileUrl  = `/uploads/${req.file.filename}`;
    req.body.fileType = req.file.mimetype;
    req.body.fileSize = req.file.size;
    const item = await Attachment.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.put('/:id',          crud.update);
router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);
module.exports = router;
*/

const router = require('express').Router();
const { Attachment, ImageGallery, Slider } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(Attachment, {
  searchFields: ['title', 'category', 'folder', 'altText', 'fileType'],
  moduleName: 'Media',
});
const { protect, requirePermission } = require('../middleware/auth');
const { fileUpload } = require('../middleware/upload');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinaryUpload');
const { logActivity } = require('../utils/activityLogger');

router.use(protect, requirePermission('media'));

function inferResourceType(mimetype = '') {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (
    mimetype.includes('pdf') ||
    mimetype.includes('document') ||
    mimetype.includes('msword') ||
    mimetype.includes('spreadsheet') ||
    mimetype.includes('text/') ||
    mimetype.includes('zip')
  ) {
    return 'raw';
  }
  return 'other';
}

function parseTags(rawTags) {
  if (Array.isArray(rawTags)) return rawTags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof rawTags === 'string') {
    return rawTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

// GET /api/media  (or /api/attachments)
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 24,
      search = '',
      resourceType,
      category,
      folder,
      isActive,
    } = req.query;

    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { category: regex },
        { folder: regex },
        { altText: regex },
        { fileType: regex },
        { tags: regex },
      ];
    }
    if (resourceType && resourceType !== 'all') query.resourceType = resourceType;
    if (category && category !== 'all') query.category = category;
    if (folder && folder !== 'all') query.folder = folder;
    if (isActive !== undefined && isActive !== '') query.isActive = isActive === 'true';

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));

    const [items, total, totalAll, imagesCount, videosCount, docsCount, folders] = await Promise.all([
      Attachment.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Attachment.countDocuments(query),
      Attachment.countDocuments(),
      Attachment.countDocuments({ resourceType: 'image' }),
      Attachment.countDocuments({ resourceType: 'video' }),
      Attachment.countDocuments({ resourceType: { $in: ['raw', 'other'] } }),
      Attachment.distinct('folder'),
    ]);

    res.json({
      success: true,
      data: items,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      summary: {
        all: totalAll,
        image: imagesCount,
        video: videosCount,
        raw: docsCount,
        folders: folders.filter(Boolean),
      },
    });
  } catch (err) {
    console.error('Media library error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/media/cms-assets  – read-only view of existing Gallery & Slider assets for easy reuse
router.get('/cms-assets', async (req, res) => {
  try {
    const [galleryImages, sliders] = await Promise.all([
      ImageGallery.find().sort({ createdAt: -1 }).limit(50).select('title imageUrl category createdAt'),
      Slider.find().sort({ createdAt: -1 }).limit(50).select('title image imagePublicId createdAt'),
    ]);

    const normalized = [
      ...galleryImages.map((g) => ({
        _id: `gallery-${g._id}`,
        title: g.title,
        fileUrl: g.imageUrl,
        resourceType: 'image',
        category: g.category || 'Image Gallery',
        source: 'Image Gallery',
        createdAt: g.createdAt,
      })),
      ...sliders
        .filter((s) => s.image)
        .map((s) => ({
          _id: `slider-${s._id}`,
          title: s.title || 'Slider Banner',
          fileUrl: s.image,
          publicId: s.imagePublicId || '',
          resourceType: 'image',
          category: 'Sliders',
          source: 'Slider',
          createdAt: s.createdAt,
        })),
    ];

    res.json({ success: true, data: normalized });
  } catch (err) {
    console.error('Media library error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.get('/:id', crud.getOne);

// POST /api/media  – single upload to Cloudinary
router.post('/', fileUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File is required' });
    }

    const inferredType = inferResourceType(req.file.mimetype);
    const cloudinaryResourceType = inferredType === 'image' ? 'image' : inferredType === 'video' ? 'video' : 'raw';
    const targetFolder = (req.body.folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '-');

    const result = await uploadToCloudinary(
      req.file.buffer,
      `admin-panel/${targetFolder}`,
      cloudinaryResourceType
    );

    const payload = {
      title: (req.body.title || req.file.originalname || 'Untitled Media').trim(),
      fileUrl: result.secure_url,
      publicId: result.public_id || '',
      resourceType: inferredType,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      format: result.format || '',
      width: result.width || null,
      height: result.height || null,
      category: (req.body.category || 'General').trim(),
      folder: targetFolder,
      altText: (req.body.altText || '').trim(),
      tags: parseTags(req.body.tags),
      uploadedBy: req.user?._id || null,
      isActive: req.body.isActive !== undefined ? req.body.isActive === 'true' || req.body.isActive === true : true,
    };

    const item = await Attachment.create(payload);

    await logActivity(req, {
      title: `Uploaded media: ${item.title}`,
      description: `${item.resourceType} (${Math.round((item.fileSize || 0) / 1024)} KB) to ${item.folder}`,
      module: 'Media Library',
      action: 'upload',
      targetId: item._id,
    });

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/media/bulk  – multiple uploads to Cloudinary
router.post('/bulk', fileUpload.array('files', 20), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one file is required' });
    }

    const targetFolder = (req.body.folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '-');
    const category = (req.body.category || 'General').trim();
    const tags = parseTags(req.body.tags);

    const createdItems = [];
    for (const file of req.files) {
      const inferredType = inferResourceType(file.mimetype);
      const cloudinaryResourceType = inferredType === 'image' ? 'image' : inferredType === 'video' ? 'video' : 'raw';
      const result = await uploadToCloudinary(
        file.buffer,
        `admin-panel/${targetFolder}`,
        cloudinaryResourceType
      );
      const item = await Attachment.create({
        title: file.originalname,
        fileUrl: result.secure_url,
        publicId: result.public_id || '',
        resourceType: inferredType,
        fileType: file.mimetype,
        fileSize: file.size,
        format: result.format || '',
        width: result.width || null,
        height: result.height || null,
        category,
        folder: targetFolder,
        tags,
        uploadedBy: req.user?._id || null,
        isActive: true,
      });
      createdItems.push(item);
    }

    await logActivity(req, {
      title: `Bulk uploaded ${createdItems.length} media file(s)`,
      description: `Uploaded to folder '${targetFolder}'`,
      module: 'Media Library',
      action: 'upload',
    });

    res.status(201).json({ success: true, data: createdItems });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/media/:id  – update metadata (and optionally replace file)
router.put('/:id', fileUpload.single('file'), async (req, res) => {
  try {
    const existing = await Attachment.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Media item not found' });

    const updates = {};
    if (req.body.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body.category !== undefined) updates.category = String(req.body.category).trim();
    if (req.body.folder !== undefined) updates.folder = String(req.body.folder).trim() || 'general';
    if (req.body.altText !== undefined) updates.altText = String(req.body.altText).trim();
    if (req.body.tags !== undefined) updates.tags = parseTags(req.body.tags);
    if (req.body.isActive !== undefined) {
      updates.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }

    if (req.file) {
      const inferredType = inferResourceType(req.file.mimetype);
      const cloudinaryResourceType = inferredType === 'image' ? 'image' : inferredType === 'video' ? 'video' : 'raw';
      const targetFolder = (updates.folder || existing.folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '-');

      const result = await uploadToCloudinary(
        req.file.buffer,
        `admin-panel/${targetFolder}`,
        cloudinaryResourceType
      );

      if (existing.publicId) {
        const oldType = existing.resourceType === 'video' ? 'video' : existing.resourceType === 'raw' || existing.resourceType === 'other' ? 'raw' : 'image';
        await deleteFromCloudinary(existing.publicId, oldType).catch(() => {});
      }

      updates.fileUrl = result.secure_url;
      updates.publicId = result.public_id || '';
      updates.resourceType = inferredType;
      updates.fileType = req.file.mimetype;
      updates.fileSize = req.file.size;
      updates.format = result.format || '';
      updates.width = result.width || null;
      updates.height = result.height || null;
    }

    const updated = await Attachment.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    await logActivity(req, {
      title: `Updated media: ${updated.title}`,
      description: `Updated metadata in '${updated.folder}'`,
      module: 'Media Library',
      action: 'update',
      targetId: updated._id,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.patch('/:id/toggle', crud.toggleStatus);

// DELETE /api/media/:id  – remove from Cloudinary & MongoDB
router.delete('/:id', async (req, res) => {
  try {
    const existing = await Attachment.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Media item not found' });

    if (existing.publicId) {
      const resType =
        existing.resourceType === 'video'
          ? 'video'
          : existing.resourceType === 'raw' || existing.resourceType === 'other'
          ? 'raw'
          : 'image';
      await deleteFromCloudinary(existing.publicId, resType).catch((err) => {
        console.warn('Cloudinary delete warning:', err.message);
      });
    }

    await Attachment.findByIdAndDelete(req.params.id);

    await logActivity(req, {
      title: `Deleted media: ${existing.title}`,
      description: `Removed from folder '${existing.folder || 'general'}'`,
      module: 'Media Library',
      action: 'delete',
      targetId: existing._id,
    });

    res.json({ success: true, message: 'Deleted successfully' });
  } catch (err) {
    console.error('Media library error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;

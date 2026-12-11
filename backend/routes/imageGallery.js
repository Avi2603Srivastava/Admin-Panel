// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
router.use(protect);
req.body.imageUrl = `/uploads/${req.file.filename}`;
*/

// NEW IMPLEMENTATION
const router = require('express').Router();
const { ImageGallery } = require('../models/models.js');
const crud   = require('../controllers/crudFactory')(ImageGallery, { searchFields: ['title', 'category'], moduleName: 'ImageGallery' });
const { protect, requirePermission } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const { logActivity } = require('../utils/activityLogger');

router.use(protect, requirePermission('media'));

router.get('/',           crud.getAll);
router.get('/:id',        crud.getOne);

// Upload single image
router.post('/', imageUpload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Image file is required' });
    const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/image-gallery', 'image');
    req.body.imageUrl = result.secure_url;
    const item = await ImageGallery.create(req.body);
    await logActivity(req, {
      title: `Uploaded Image: ${item.title}`,
      description: `Category: ${item.category || 'General'}`,
      module: 'Image Gallery',
      action: 'upload',
      targetId: item._id,
    });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Upload multiple images at once
router.post('/bulk', imageUpload.array('images', 20), async (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ success: false, message: 'No images provided' });
    const uploadedDocs = [];
    for (const f of req.files) {
      const result = await uploadToCloudinary(f.buffer, 'admin-panel/image-gallery', 'image');
      uploadedDocs.push({
        title: f.originalname,
        imageUrl: result.secure_url,
        category: req.body.category || 'General',
      });
    }
    const items = await ImageGallery.insertMany(uploadedDocs);
    await logActivity(req, {
      title: `Bulk uploaded ${items.length} gallery image(s)`,
      description: `Category: ${req.body.category || 'General'}`,
      module: 'Image Gallery',
      action: 'upload',
    });
    res.status(201).json({ success: true, data: items });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/image-gallery', 'image');
      req.body.imageUrl = result.secure_url;
    }
    const item = await ImageGallery.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    await logActivity(req, {
      title: `Updated Image: ${item.title}`,
      description: `Category: ${item.category || 'General'}`,
      module: 'Image Gallery',
      action: 'update',
      targetId: item._id,
    });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);

module.exports = router;

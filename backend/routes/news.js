// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
router.use(protect);
if (req.file) req.body.imageUrl = `/uploads/${req.file.filename}`;
*/

// NEW IMPLEMENTATION
const router = require('express').Router();
const { News } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(News, { searchFields: ['title', 'category', 'tags'] });
const { protect, requirePermission } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const { logActivity } = require('../utils/activityLogger');

const makeSlug = (title = '') => String(title).toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');

router.use(protect, requirePermission('news'));
router.get('/',   crud.getAll);
router.get('/:id', crud.getOne);
router.post('/', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/news', 'image');
      req.body.imageUrl = result.secure_url;
    }
    if (!req.body.slug && req.body.title) req.body.slug = makeSlug(req.body.title);
    if (req.body.published !== undefined && req.body.isActive === undefined) {
      req.body.isActive = req.body.published === true || req.body.published === 'true';
    }
    if (req.body.tags && typeof req.body.tags === 'string') req.body.tags = req.body.tags.split(',').map(t => t.trim()).filter(Boolean);
    const item = await News.create(req.body);
    await logActivity(req, { title: `Created News: ${item.title}`, description: `Category: ${item.category || 'General'}`, module: 'News', action: 'create', targetId: item._id });
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.put('/:id', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/news', 'image');
      req.body.imageUrl = result.secure_url;
    }
    if (req.body.published !== undefined && req.body.isActive === undefined) {
      req.body.isActive = req.body.published === true || req.body.published === 'true';
    }
    if (req.body.tags && typeof req.body.tags === 'string') req.body.tags = req.body.tags.split(',').map(t => t.trim()).filter(Boolean);
    const item = await News.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    await logActivity(req, { title: `Updated News: ${item.title}`, description: `Category: ${item.category || 'General'}`, module: 'News', action: 'update', targetId: item._id });
    res.json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.patch('/:id/toggle',   crud.toggleStatus);
router.patch('/:id/feature',  async (req, res) => {
  try {
    const item = await News.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    item.isFeatured = !item.isFeatured;
    await item.save();
    await logActivity(req, { title: `${item.isFeatured ? 'Featured' : 'Unfeatured'} News: ${item.title}`, description: 'Toggled featured status', module: 'News', action: 'toggle', targetId: item._id });
    res.json({ success: true, data: item });
  } catch (err) {
    console.error('News feature toggle error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});
router.delete('/:id', crud.remove);
module.exports = router;

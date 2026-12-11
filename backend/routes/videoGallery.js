// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
vgRouter.use(protect);
if (req.file) req.body.thumbnail = `/uploads/${req.file.filename}`;
*/

// NEW IMPLEMENTATION
const vgRouter = require('express').Router();
const { VideoGallery } = require('../models/models.js');
const vgCrud  = require('../controllers/crudFactory')(VideoGallery, { searchFields: ['title', 'category'], moduleName: 'VideoGallery' });
const { protect, requirePermission } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const { logActivity } = require('../utils/activityLogger');

vgRouter.use(protect, requirePermission('media'));
vgRouter.get('/',           vgCrud.getAll);
vgRouter.get('/:id',        vgCrud.getOne);
vgRouter.post('/', imageUpload.single('thumbnail'), async (req, res) => {
  try {
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/video-thumbnails', 'image');
      req.body.thumbnail = result.secure_url;
    }
    if (req.body.date === '') req.body.date = null;
    const item = await VideoGallery.create(req.body);
    await logActivity(req, {
      title: `Added Video: ${item.title}`,
      description: `Category: ${item.category || 'General'}`,
      module: 'Video Gallery',
      action: 'create',
      targetId: item._id,
    });
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
vgRouter.put('/:id', imageUpload.single('thumbnail'), async (req, res) => {
  try {
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/video-thumbnails', 'image');
      req.body.thumbnail = result.secure_url;
    }
    if (req.body.date === '') req.body.date = null;
    const item = await VideoGallery.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    await logActivity(req, {
      title: `Updated Video: ${item.title}`,
      description: `Category: ${item.category || 'General'}`,
      module: 'Video Gallery',
      action: 'update',
      targetId: item._id,
    });
    res.json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
vgRouter.patch('/:id/toggle', vgCrud.toggleStatus);
vgRouter.delete('/:id',       vgCrud.remove);

module.exports = vgRouter;

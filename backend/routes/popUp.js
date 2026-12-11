// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
router.use(protect);
if (req.file) req.body.imageUrl = `/uploads/${req.file.filename}`;
*/

// NEW IMPLEMENTATION
const router = require('express').Router();
const { Popup } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(Popup, { searchFields: ['title', 'name'], moduleName: 'Popup' });
const { protect, requirePermission } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const { logActivity } = require('../utils/activityLogger');

function normalizePopupPayload(body = {}) {
  if (!body.title && body.name) body.title = body.name;
  if (!body.name && body.title) body.name = body.title;
  if (!body.content && body.description) body.content = body.description;
  if (!body.linkUrl && body.webUrl) body.linkUrl = body.webUrl;
  return body;
}

router.use(protect, requirePermission('popup'));
router.get('/',   crud.getAll);
router.get('/:id', crud.getOne);
router.post('/', imageUpload.single('image'), async (req, res) => {
  try {
    normalizePopupPayload(req.body);
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/popups', 'image');
      req.body.imageUrl = result.secure_url;
    }
    const item = await Popup.create(req.body);
    await logActivity(req, {
      title: `Created Popup: ${item.title || item.name}`,
      description: 'Added popup announcement',
      module: 'Popup',
      action: 'create',
      targetId: item._id,
    });
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.put('/:id', imageUpload.single('image'), async (req, res) => {
  try {
    normalizePopupPayload(req.body);
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/popups', 'image');
      req.body.imageUrl = result.secure_url;
    }
    const item = await Popup.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    await logActivity(req, {
      title: `Updated Popup: ${item.title || item.name}`,
      description: 'Modified popup announcement',
      module: 'Popup',
      action: 'update',
      targetId: item._id,
    });
    res.json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);
module.exports = router;

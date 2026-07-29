// ─── Video Gallery ────────────────────────────────────────────────────────────
const vgRouter = require('express').Router();
const { VideoGallery } = require('../models/models.js');
const vgCrud  = require('../controllers/crudFactory')(VideoGallery, { searchFields: ['title', 'category'] });
const { protect } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

vgRouter.use(protect);
vgRouter.get('/',           vgCrud.getAll);
vgRouter.get('/:id',        vgCrud.getOne);
vgRouter.post('/', imageUpload.single('thumbnail'), async (req, res) => {
  try {
    if (req.file) req.body.thumbnail = `/uploads/${req.file.filename}`;
    const item = await VideoGallery.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
vgRouter.put('/:id', imageUpload.single('thumbnail'), async (req, res) => {
  try {
    if (req.file) req.body.thumbnail = `/uploads/${req.file.filename}`;
    const item = await VideoGallery.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
vgRouter.patch('/:id/toggle', vgCrud.toggleStatus);
vgRouter.delete('/:id',       vgCrud.remove);

module.exports = vgRouter;
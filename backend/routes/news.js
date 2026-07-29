const router = require('express').Router();
const { News } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(News, { searchFields: ['title', 'category', 'tags'] });
const { protect } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

const makeSlug = (title) => title.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');


router.use(protect);
router.get('/',   crud.getAll);
router.get('/:id', crud.getOne);
router.post('/', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) req.body.imageUrl = `/uploads/${req.file.filename}`;
    if (!req.body.slug) req.body.slug = makeSlug(req.body.title);
    if (req.body.tags && typeof req.body.tags === 'string') req.body.tags = req.body.tags.split(',').map(t => t.trim());
    const item = await News.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.put('/:id', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) req.body.imageUrl = `/uploads/${req.file.filename}`;
    if (req.body.tags && typeof req.body.tags === 'string') req.body.tags = req.body.tags.split(',').map(t => t.trim());
    const item = await News.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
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
    res.json({ success: true, data: item });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.delete('/:id', crud.remove);
module.exports = router;
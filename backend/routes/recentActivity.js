const router = require('express').Router();
const { RecentActivity } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(RecentActivity, { searchFields: ['title', 'category'] });
const { protect } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

router.use(protect);
router.get('/',   crud.getAll);
router.get('/:id', crud.getOne);
router.post('/', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) req.body.imageUrl = `/uploads/${req.file.filename}`;
    const item = await RecentActivity.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.put('/:id', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) req.body.imageUrl = `/uploads/${req.file.filename}`;
    const item = await RecentActivity.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);
module.exports = router;
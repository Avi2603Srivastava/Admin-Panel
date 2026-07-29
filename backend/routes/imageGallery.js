const router = require('express').Router();
const { ImageGallery } = require('../models/models.js');
const crud   = require('../controllers/crudFactory')(ImageGallery, { searchFields: ['title', 'category'] });
const { protect } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

router.use(protect);

router.get('/',           crud.getAll);
router.get('/:id',        crud.getOne);

// Upload single image
router.post('/', imageUpload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Image file is required' });
    req.body.imageUrl = `/uploads/${req.file.filename}`;
    const item = await ImageGallery.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Upload multiple images at once
router.post('/bulk', imageUpload.array('images', 20), async (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ success: false, message: 'No images provided' });
    const items = await ImageGallery.insertMany(
      req.files.map((f) => ({ title: f.originalname, imageUrl: `/uploads/${f.filename}`, category: req.body.category || 'General' }))
    );
    res.status(201).json({ success: true, data: items });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) req.body.imageUrl = `/uploads/${req.file.filename}`;
    const item = await ImageGallery.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);

module.exports = router;
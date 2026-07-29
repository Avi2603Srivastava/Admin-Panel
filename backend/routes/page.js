const router  = require('express').Router();
const { Page } = require('../models/models');
const crud    = require('../controllers/crudFactory')(Page, { searchFields: ['title', 'slug'] });
const { protect } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

// router.use(protect);

router.get('/',             crud.getAll);
router.get('/:id',          crud.getOne);
router.post(
  '/',
  imageUpload.single('featuredImage'),
  async (req, res) => {
    try {
      if (req.file) {
        req.body.featuredImage = `/uploads/${req.file.filename}`;
      }

      // Agar customUrl nahi bheja to pageTitle se bana do
      if (!req.body.customUrl && req.body.pageTitle) {
        req.body.customUrl = req.body.pageTitle
          .toLowerCase()
          .trim()
          .replace(/\s+/g, '-')
          .replace(/[^\w-]/g, '');
      }

      const page = await Page.create(req.body);

      res.status(201).json({
        success: true,
        data: page,
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err.message,
      });
    }
  }
);
router.put('/:id',
  imageUpload.single('featuredImage'),
  async (req, res) => {
    try {
      if (req.file) req.body.featuredImage = `/uploads/${req.file.filename}`;
      const page = await Page.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!page) return res.status(404).json({ success: false, message: 'Not found' });
      res.json({ success: true, data: page });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  }
);
router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);

module.exports = router;
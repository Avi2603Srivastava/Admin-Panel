// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
const router  = require('express').Router();
const { Page } = require('../models/models');
const crud    = require('../controllers/crudFactory')(Page, { searchFields: ['title', 'slug'] });
const { protect } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
...
*/

// NEW IMPLEMENTATION
const router  = require('express').Router();
const { Page } = require('../models/models');
const crud    = require('../controllers/crudFactory')(Page, {
  searchFields: ['pageTitle', 'pageHeading', 'customUrl'],
  moduleName: 'Pages',
});
const { protect, requirePermission } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');
const { logActivity } = require('../utils/activityLogger');

router.get('/',             crud.getAll);
router.get('/:id',          crud.getOne);
router.post(
  '/',
  protect,
  requirePermission('pages'),
  imageUpload.single('featuredImage'),
  async (req, res) => {
    try {
      if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/pages', 'image');
        req.body.featuredImage = result.secure_url;
      }

      if (req.body.menu === '') {
        req.body.menu = null;
      }

      if (!req.body.customUrl && req.body.pageTitle) {
        req.body.customUrl = req.body.pageTitle
          .toLowerCase()
          .trim()
          .replace(/\s+/g, '-')
          .replace(/[^\w-]/g, '');
      }

      const page = await Page.create(req.body);
      await logActivity(req, {
        title: `Created Page: ${page.pageTitle || page.pageHeading}`,
        description: `URL: /${page.customUrl}`,
        module: 'Pages',
        action: 'create',
        targetId: page._id,
      });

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
router.put(
  '/:id',
  protect,
  requirePermission('pages'),
  imageUpload.single('featuredImage'),
  async (req, res) => {
    try {
      if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/pages', 'image');
        req.body.featuredImage = result.secure_url;
      }
      if (req.body.menu === '') {
        req.body.menu = null;
      }
      const page = await Page.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!page) return res.status(404).json({ success: false, message: 'Not found' });
      await logActivity(req, {
        title: `Updated Page: ${page.pageTitle || page.pageHeading}`,
        description: `URL: /${page.customUrl}`,
        module: 'Pages',
        action: 'update',
        targetId: page._id,
      });
      res.json({ success: true, data: page });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  }
);
router.patch('/:id/toggle', protect, requirePermission('pages'), crud.toggleStatus);
router.delete('/:id',       protect, requirePermission('pages'), crud.remove);

module.exports = router;

// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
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
*/

const router = require('express').Router();
const { RecentActivity } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(RecentActivity, {
  searchFields: ['title', 'description', 'module', 'adminName', 'adminEmail', 'category'],
  moduleName: 'RecentActivity',
});
const { protect, restrictTo, requirePermission } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary } = require('../utils/cloudinaryUpload');

router.use(protect, requirePermission('activity_logs'));

// GET /api/recent-activity  – filterable paginated activity logs
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      module: moduleFilter,
      action,
      adminId,
      category,
      startDate,
      endDate,
      isActive,
    } = req.query;

    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { description: regex },
        { module: regex },
        { adminName: regex },
        { adminEmail: regex },
        { category: regex },
      ];
    }
    if (moduleFilter && moduleFilter !== 'all') query.module = moduleFilter;
    if (action && action !== 'all') query.action = action;
    if (adminId && adminId !== 'all') query.adminId = adminId;
    if (category && category !== 'all') query.category = category;
    if (isActive !== undefined && isActive !== '') query.isActive = isActive === 'true';

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const [items, total, modules, actions] = await Promise.all([
      RecentActivity.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      RecentActivity.countDocuments(query),
      RecentActivity.distinct('module'),
      RecentActivity.distinct('action'),
    ]);

    res.json({
      success: true,
      data: items,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      filters: {
        modules: modules.filter(Boolean).sort(),
        actions: actions.filter(Boolean).sort(),
      },
    });
  } catch (err) {
    console.error('Activity logs error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.get('/:id', crud.getOne);

router.post('/', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/activity', 'image');
      req.body.imageUrl = result.secure_url;
    }
    if (!req.body.adminName && req.user) {
      req.body.adminName =
        [req.user.firstName, req.user.lastName].filter(Boolean).join(' ').trim() || req.user.email;
      req.body.adminId = req.user._id || null;
      req.body.adminEmail = req.user.email || '';
    }
    const item = await RecentActivity.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', imageUpload.single('image'), async (req, res) => {
  try {
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/activity', 'image');
      req.body.imageUrl = result.secure_url;
    }
    const item = await RecentActivity.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id', restrictTo('superadmin', 'admin'), crud.remove);

module.exports = router;

// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// router.use(protect);

// NEW IMPLEMENTATION
const router = require('express').Router();
const { FbGallery } = require('../models/models');
const crud = require('../controllers/crudFactory')(FbGallery);
const { protect, requirePermission } = require('../middleware/auth');

router.use(protect, requirePermission('media'));
router.get('/',             crud.getAll);
router.get('/:id',          crud.getOne);
router.post('/',            crud.create);
router.put('/:id',          crud.update);
router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);
module.exports = router;

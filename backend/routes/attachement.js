const router = require('express').Router();
const { Attachment } = require('../models/models.js');
const crud = require('../controllers/crudFactory')(Attachment);
const { protect } = require('../middleware/auth');
const { fileUpload } = require('../middleware/upload');

router.use(protect);
router.get('/',   crud.getAll);
router.get('/:id', crud.getOne);
router.post('/', fileUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'File is required' });
    req.body.fileUrl  = `/uploads/${req.file.filename}`;
    req.body.fileType = req.file.mimetype;
    req.body.fileSize = req.file.size;
    const item = await Attachment.create(req.body);
    res.status(201).json({ success: true, data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});
router.put('/:id',          crud.update);
router.patch('/:id/toggle', crud.toggleStatus);
router.delete('/:id',       crud.remove);
module.exports = router;
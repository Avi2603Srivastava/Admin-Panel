// const router = require('express').Router();
// const { Slider } = require('../models/models.js');
// const crud = require('../controllers/crudFactory')(Slider);
// const { protect } = require('../middleware/auth');
// const { imageUpload } = require('../middleware/upload');

// // router.use(protect);

// router.get('/',   crud.getAll);
// router.get('/:id', crud.getOne);
// router.post('/', imageUpload.single('image'), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ success: false, message: 'Slider image is required' });
//     req.body.image = `/uploads/${req.file.filename}`;
//     const item = await Slider.create(req.body);
//     res.status(201).json({ success: true, data: item });
//   } catch (err) { res.status(400).json({ success: false, message: err.message }); }
// });
// router.put('/:id', imageUpload.single('image'), async (req, res) => {
//   try {
//     if (req.file) req.body.image = `/uploads/${req.file.filename}`;
//     const item = await Slider.findByIdAndUpdate(req.params.id, req.body, { new: true });
//     if (!item) return res.status(404).json({ success: false, message: 'Not found' });
//     res.json({ success: true, data: item });
//   } catch (err) { res.status(400).json({ success: false, message: err.message }); }
// });
// router.post('/reorder', async (req, res) => {
//   try {
//     await Promise.all(req.body.map(({ id, order }) => Slider.findByIdAndUpdate(id, { order })));
//     res.json({ success: true, message: 'Order updated' });
//   } catch (err) { res.status(500).json({ success: false, message: err.message }); }
// });
// router.patch('/:id/toggle', crud.toggleStatus);
// router.delete('/:id',       crud.remove);
// module.exports = router;

const router = require("express").Router();
const { Slider } = require("../models/models.js");
const crud = require("../controllers/crudFactory")(Slider, {
  searchFields: ["title", "name", "description"],
  moduleName: "Sliders",
});
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// const { protect } = require("../middleware/auth");
// NEW IMPLEMENTATION
const { protect, requirePermission } = require("../middleware/auth");
const { imageUpload } = require("../middleware/upload");
const { uploadToCloudinary, deleteFromCloudinary } = require("../utils/cloudinaryUpload");
const { logActivity } = require("../utils/activityLogger");

function syncSliderPayload(body = {}) {
  if (body.name && !body.title) body.title = body.name;
  if (body.title && !body.name) body.name = body.title;
  if (body.sequence !== undefined && body.order === undefined) body.order = Number(body.sequence) || 0;
  if (body.order !== undefined && body.sequence === undefined) body.sequence = Number(body.order) || 0;
  return body;
}

// Public GET endpoints
router.get("/", crud.getAll);
router.get("/:id", crud.getOne);

// Protected CMS mutating endpoints
router.post(
  "/",
  // OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
  // protect,
  // NEW IMPLEMENTATION
  protect,
  requirePermission("sliders"),
  imageUpload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Slider image is required",
        });
      }

      const result = await uploadToCloudinary(req.file.buffer, "admin-panel/sliders", "image");
      req.body.image = result.secure_url;
      req.body.imagePublicId = result.public_id;
      syncSliderPayload(req.body);

      const item = await Slider.create(req.body);

      await logActivity(req, {
        title: `Created Slider: ${item.name || item.title || "Slider Banner"}`,
        description: `Order: ${item.sequence ?? item.order ?? 0}`,
        module: "Sliders",
        action: "create",
        targetId: item._id,
      });

      res.status(201).json({
        success: true,
        data: item,
      });
    } catch (err) {
      console.error("Create slider error:", err.message);
      res.status(400).json({
        success: false,
        message: err.message,
      });
    }
  }
);

router.put(
  "/:id",
  protect,
  requirePermission("sliders"),
  imageUpload.single("image"),
  async (req, res) => {
    try {
      const existingSlider = await Slider.findById(req.params.id);
      if (!existingSlider) {
        return res.status(404).json({
          success: false,
          message: "Slider not found",
        });
      }

      if (req.file) {
        const result = await uploadToCloudinary(req.file.buffer, "admin-panel/sliders", "image");
        req.body.image = result.secure_url;
        req.body.imagePublicId = result.public_id;

        if (existingSlider.imagePublicId) {
          await deleteFromCloudinary(existingSlider.imagePublicId, "image").catch(() => {});
        }
      }

      syncSliderPayload(req.body);
      const item = await Slider.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });

      await logActivity(req, {
        title: `Updated Slider: ${item.name || item.title || item._id}`,
        description: `Order: ${item.sequence ?? item.order ?? 0}`,
        module: "Sliders",
        action: "update",
        targetId: item._id,
      });

      res.json({
        success: true,
        data: item,
      });
    } catch (err) {
      console.error("Update slider error:", err.message);
      res.status(400).json({
        success: false,
        message: err.message,
      });
    }
  }
);

router.post(
  "/reorder",
  protect,
  requirePermission("sliders"),
  async (req, res) => {
    try {
      if (!Array.isArray(req.body)) {
        return res.status(400).json({ success: false, message: "Reorder payload must be an array" });
      }
      await Promise.all(
        req.body.map(({ id, order, sequence }) => {
          const nextOrder = Number(order ?? sequence ?? 0);
          return Slider.findByIdAndUpdate(id, { order: nextOrder, sequence: nextOrder });
        })
      );

      await logActivity(req, {
        title: "Reordered Sliders",
        description: `Updated order for ${req.body.length} slider(s)`,
        module: "Sliders",
        action: "update",
      });

      res.json({
        success: true,
        message: "Order updated",
      });
    } catch (err) {
      console.error("Reorder slider error:", err.message);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  }
);

router.patch("/:id/toggle", protect, requirePermission("sliders"), crud.toggleStatus);

router.delete(
  "/:id",
  protect,
  requirePermission("sliders"),
  async (req, res) => {
    try {
      const slider = await Slider.findById(req.params.id);
      if (!slider) {
        return res.status(404).json({
          success: false,
          message: "Slider not found",
        });
      }

      if (slider.imagePublicId) {
        await deleteFromCloudinary(slider.imagePublicId, "image").catch(() => {});
      }

      await Slider.findByIdAndDelete(req.params.id);

      await logActivity(req, {
        title: `Deleted Slider: ${slider.name || slider.title || slider._id}`,
        description: "Removed slider banner",
        module: "Sliders",
        action: "delete",
        targetId: slider._id,
      });

      res.json({
        success: true,
        message: "Slider deleted successfully",
      });
    } catch (err) {
      console.error("Delete slider error:", err.message);
      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  }
);

module.exports = router;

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

const crud = require("../controllers/crudFactory")(Slider);

const { protect } = require("../middleware/auth");

const { imageUpload } = require("../middleware/upload");

const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../utils/cloudinaryUpload");


// ======================================================
// AUTH PROTECTION
// ======================================================

// Production mein uncomment karo
// router.use(protect);


// ======================================================
// GET ALL SLIDERS
// ======================================================

router.get("/", crud.getAll);


// ======================================================
// GET SINGLE SLIDER
// ======================================================

router.get("/:id", crud.getOne);


// ======================================================
// CREATE SLIDER
// ======================================================

router.post(
  "/",

  imageUpload.single("image"),

  async (req, res) => {
    try {

      // --------------------------------------------------
      // Check Image
      // --------------------------------------------------

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Slider image is required",
        });
      }


      // --------------------------------------------------
      // Upload Image to Cloudinary
      // --------------------------------------------------

      const result = await uploadToCloudinary(
        req.file.buffer,
        "admin-panel/sliders",
        "image"
      );


      // --------------------------------------------------
      // Save Cloudinary Data
      // --------------------------------------------------

      req.body.image = result.secure_url;

      req.body.imagePublicId = result.public_id;


      // --------------------------------------------------
      // Create Slider
      // --------------------------------------------------

      const item = await Slider.create(req.body);


      // --------------------------------------------------
      // Response
      // --------------------------------------------------

      res.status(201).json({
        success: true,
        data: item,
      });


    } catch (err) {

      console.error(
        "Create slider error:",
        err
      );


      res.status(400).json({
        success: false,
        message: err.message,
      });

    }
  }
);


// ======================================================
// UPDATE SLIDER
// ======================================================

router.put(
  "/:id",

  imageUpload.single("image"),

  async (req, res) => {

    try {

      // --------------------------------------------------
      // Find Existing Slider
      // --------------------------------------------------

      const existingSlider =
        await Slider.findById(req.params.id);


      if (!existingSlider) {

        return res.status(404).json({
          success: false,
          message: "Slider not found",
        });

      }


      // --------------------------------------------------
      // If New Image Uploaded
      // --------------------------------------------------

      if (req.file) {

        // Upload new image
        const result = await uploadToCloudinary(
          req.file.buffer,
          "admin-panel/sliders",
          "image"
        );


        // Save new Cloudinary URL
        req.body.image = result.secure_url;

        // Save new public ID
        req.body.imagePublicId = result.public_id;


        // ------------------------------------------------
        // Delete Old Image
        // ------------------------------------------------

        if (existingSlider.imagePublicId) {

          await deleteFromCloudinary(
            existingSlider.imagePublicId,
            "image"
          );

        }

      }


      // --------------------------------------------------
      // Update Slider
      // --------------------------------------------------

      const item =
        await Slider.findByIdAndUpdate(
          req.params.id,

          req.body,

          {
            new: true,
            runValidators: true,
          }
        );


      // --------------------------------------------------
      // Response
      // --------------------------------------------------

      res.json({
        success: true,
        data: item,
      });


    } catch (err) {

      console.error(
        "Update slider error:",
        err
      );


      res.status(400).json({
        success: false,
        message: err.message,
      });

    }

  }
);


// ======================================================
// REORDER SLIDERS
// ======================================================

router.post(
  "/reorder",

  async (req, res) => {

    try {

      await Promise.all(

        req.body.map(
          ({ id, order }) =>

            Slider.findByIdAndUpdate(
              id,
              { order }
            )
        )

      );


      res.json({

        success: true,

        message: "Order updated",

      });


    } catch (err) {

      console.error(
        "Reorder slider error:",
        err
      );


      res.status(500).json({

        success: false,

        message: err.message,

      });

    }

  }
);


// ======================================================
// TOGGLE SLIDER STATUS
// ======================================================

router.patch(
  "/:id/toggle",

  crud.toggleStatus
);


// ======================================================
// DELETE SLIDER
// ======================================================

router.delete(
  "/:id",

  async (req, res) => {

    try {

      // --------------------------------------------------
      // Find Slider
      // --------------------------------------------------

      const slider =
        await Slider.findById(req.params.id);


      if (!slider) {

        return res.status(404).json({

          success: false,

          message: "Slider not found",

        });

      }


      // --------------------------------------------------
      // Delete Image From Cloudinary
      // --------------------------------------------------

      if (slider.imagePublicId) {

        await deleteFromCloudinary(
          slider.imagePublicId,
          "image"
        );

      }


      // --------------------------------------------------
      // Delete Slider From MongoDB
      // --------------------------------------------------

      await Slider.findByIdAndDelete(
        req.params.id
      );


      // --------------------------------------------------
      // Response
      // --------------------------------------------------

      res.json({

        success: true,

        message: "Slider deleted successfully",

      });


    } catch (err) {

      console.error(
        "Delete slider error:",
        err
      );


      res.status(500).json({

        success: false,

        message: err.message,

      });

    }

  }
);


module.exports = router;
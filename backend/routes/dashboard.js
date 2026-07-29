const router = require('express').Router();
const { protect } = require('../middleware/auth');
const {
  Menu, Page, ImageGallery, VideoGallery, FbGallery,
  Popup, Attachment, RecentActivity, Slider, News,
} = require('../models/models');

router.use(protect);

// GET /api/dashboard/stats
router.get('/stats', async (req, res) => {
  try {
    const [
      menus, pages, images, videos, fbAlbums,
      popups, attachments, activities, sliders, news,
    ] = await Promise.all([
      Menu.countDocuments(),
      Page.countDocuments(),
      ImageGallery.countDocuments(),
      VideoGallery.countDocuments(),
      FbGallery.countDocuments(),
      Popup.countDocuments({ isActive: true }),
      Attachment.countDocuments(),
      RecentActivity.countDocuments(),
      Slider.countDocuments({ isActive: true }),
      News.countDocuments(),
    ]);
    res.json({
      success: true,
      data: { menus, pages, images, videos, fbAlbums, popups, attachments, activities, sliders, news },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/dashboard/recent  – latest 5 items from each module
router.get('/recent', async (req, res) => {
  try {
    const [recentNews, recentImages, recentActivities] = await Promise.all([
      News.find().sort({ createdAt: -1 }).limit(5).select('title createdAt isActive'),
      ImageGallery.find().sort({ createdAt: -1 }).limit(5).select('title imageUrl createdAt'),
      RecentActivity.find().sort({ createdAt: -1 }).limit(5).select('title date imageUrl'),
    ]);
    res.json({ success: true, data: { recentNews, recentImages, recentActivities } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
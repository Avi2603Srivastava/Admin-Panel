const router = require('express').Router();
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// const { protect } = require('../middleware/auth');
const { protect, requirePermission } = require('../middleware/auth');
const {
  Menu, Page, ImageGallery, VideoGallery, FbGallery,
  Popup, Attachment, RecentActivity, Slider, News, Contact, Admin,
} = require('../models/models');

// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// router.use(protect);
router.use(protect, requirePermission('dashboard'));

// GET /api/dashboard/stats
router.get('/stats', async (req, res) => {
  try {
    // OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
    /*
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
    */

    const [
      menus, pages, images, videos, fbAlbums,
      popups, attachments, activities, sliders, news,
      contacts, newContacts, admins,
    ] = await Promise.all([
      Menu.countDocuments(),
      Page.countDocuments(),
      ImageGallery.countDocuments(),
      VideoGallery.countDocuments(),
      FbGallery.countDocuments(),
      Popup.countDocuments(),
      Attachment.countDocuments(),
      RecentActivity.countDocuments(),
      Slider.countDocuments(),
      News.countDocuments(),
      Contact.countDocuments(),
      Contact.countDocuments({ status: 'new' }),
      Admin.countDocuments(),
    ]);

    res.json({
      success: true,
      data: {
        totalPages: pages,
        totalNews: news,
        totalMenus: menus,
        totalSliders: sliders,
        totalImages: images,
        totalVideos: videos,
        totalPopups: popups,
        totalMedia: attachments,
        totalContacts: contacts,
        newContacts,
        totalAdmins: admins,
        totalActivities: activities,
        // Preserved legacy keys for existing consumers
        menus,
        pages,
        images,
        videos,
        fbAlbums,
        popups,
        attachments,
        activities,
        sliders,
        news,
        contacts,
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/dashboard/recent  – latest 5 items from each module
router.get('/recent', async (req, res) => {
  try {
    const [recentNews, recentImages, recentActivities] = await Promise.all([
      News.find().sort({ createdAt: -1 }).limit(5).select('title createdAt isActive'),
      ImageGallery.find().sort({ createdAt: -1 }).limit(5).select('title imageUrl createdAt'),
      RecentActivity.find().sort({ createdAt: -1 }).limit(5).select('title description module adminName category date imageUrl createdAt'),
    ]);
    res.json({ success: true, data: { recentNews, recentImages, recentActivities } });
  } catch (err) {
    console.error('Dashboard recent error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
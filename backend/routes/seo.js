const router = require('express').Router();
const { Page, News, WebsiteSettings } = require('../models/models');
const { protect, requirePermission } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');

router.use(protect, requirePermission('seo'));

function scoreItemSeo({ title, metaTitle, metaDescription, metaKeywords, slug }) {
  const issues = [];
  let score = 100;

  const effectiveTitle = (metaTitle || title || '').trim();
  if (!effectiveTitle) {
    issues.push('Missing SEO title');
    score -= 30;
  } else if (effectiveTitle.length < 20 || effectiveTitle.length > 65) {
    issues.push('Title length outside 20-65 chars');
    score -= 10;
  }

  const desc = (metaDescription || '').trim();
  if (!desc) {
    issues.push('Missing meta description');
    score -= 35;
  } else if (desc.length < 50 || desc.length > 160) {
    issues.push('Meta description outside 50-160 chars');
    score -= 15;
  }

  if (!(metaKeywords || '').trim()) {
    issues.push('Missing meta keywords');
    score -= 15;
  }

  if (!(slug || '').trim()) {
    issues.push('Missing URL slug');
    score -= 20;
  }

  return { score: Math.max(0, score), issues };
}

async function getOrCreateSettings() {
  let doc = await WebsiteSettings.findOne({ key: 'default' });
  if (!doc) {
    doc = await WebsiteSettings.create({ key: 'default' });
  }
  return doc;
}

// GET /api/seo/overview
router.get('/overview', async (req, res) => {
  try {
    const [settings, pages, news] = await Promise.all([
      getOrCreateSettings(),
      Page.find().sort({ updatedAt: -1 }).select(
        'pageHeading pageTitle customUrl metaTitle metaDescriptions metaKeywords ogTitle ogDescription ogImage canonicalUrl noIndex isActive isPublish updatedAt'
      ),
      News.find().sort({ updatedAt: -1 }).select(
        'title slug excerpt metaTitle metaDescription metaKeywords ogImage canonicalUrl noIndex isActive updatedAt'
      ),
    ]);

    const auditedPages = pages.map((p) => {
      const audit = scoreItemSeo({
        title: p.pageTitle || p.pageHeading,
        metaTitle: p.metaTitle,
        metaDescription: p.metaDescriptions,
        metaKeywords: p.metaKeywords,
        slug: p.customUrl,
      });
      return { ...p.toObject(), seoAudit: audit };
    });

    const auditedNews = news.map((n) => {
      const audit = scoreItemSeo({
        title: n.title,
        metaTitle: n.metaTitle,
        metaDescription: n.metaDescription || n.excerpt,
        metaKeywords: n.metaKeywords,
        slug: n.slug,
      });
      return { ...n.toObject(), seoAudit: audit };
    });

    const allAudits = [...auditedPages, ...auditedNews];
    const avgScore = allAudits.length
      ? Math.round(allAudits.reduce((sum, item) => sum + item.seoAudit.score, 0) / allAudits.length)
      : 100;

    res.json({
      success: true,
      data: {
        globalSeo: settings.seo || {},
        siteName: settings.siteName || 'CMS Pro Website',
        pages: auditedPages,
        news: auditedNews,
        stats: {
          totalPages: auditedPages.length,
          totalNews: auditedNews.length,
          pagesMissingMetaDesc: auditedPages.filter((p) => !(p.metaDescriptions || '').trim()).length,
          newsMissingMetaDesc: auditedNews.filter((n) => !(n.metaDescription || '').trim()).length,
          noIndexCount: allAudits.filter((i) => i.noIndex).length,
          avgScore,
        },
      },
    });
  } catch (err) {
    console.error('SEO error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/seo/global
router.put('/global', async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const allowed = [
      'defaultMetaTitle',
      'titleSeparator',
      'defaultMetaDescription',
      'defaultMetaKeywords',
      'defaultOgImage',
      'canonicalBaseUrl',
      'robotsTxt',
      'googleSiteVerification',
    ];

    settings.seo = settings.seo || {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        settings.seo[key] = String(req.body[key]);
      }
    }
    settings.updatedBy = req.user?._id || null;
    await settings.save();

    await logActivity(req, {
      title: 'Updated Global SEO Settings',
      description: 'Modified default meta tags, robots.txt, or verification settings',
      module: 'SEO',
      action: 'update',
      targetId: settings._id,
    });

    res.json({ success: true, data: settings.seo });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/seo/page/:id
router.put('/page/:id', async (req, res) => {
  try {
    const allowed = [
      'metaTitle',
      'metaDescriptions',
      'metaKeywords',
      'customUrl',
      'ogTitle',
      'ogDescription',
      'ogImage',
      'canonicalUrl',
      'noIndex',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updated = await Page.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ success: false, message: 'Page not found' });

    await logActivity(req, {
      title: `Updated Page SEO: ${updated.pageTitle || updated.pageHeading}`,
      description: `Slug: /${updated.customUrl}`,
      module: 'SEO',
      action: 'update',
      targetId: updated._id,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/seo/news/:id
router.put('/news/:id', async (req, res) => {
  try {
    const allowed = [
      'metaTitle',
      'metaDescription',
      'metaKeywords',
      'slug',
      'ogImage',
      'canonicalUrl',
      'noIndex',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updated = await News.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ success: false, message: 'News article not found' });

    await logActivity(req, {
      title: `Updated News SEO: ${updated.title}`,
      description: `Slug: /news/${updated.slug}`,
      module: 'SEO',
      action: 'update',
      targetId: updated._id,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/seo/sitemap-preview
router.get('/sitemap-preview', async (req, res) => {
  try {
    const [settings, pages, news] = await Promise.all([
      getOrCreateSettings(),
      Page.find({ isActive: true, noIndex: { $ne: true } }).select('customUrl updatedAt'),
      News.find({ isActive: true, noIndex: { $ne: true } }).select('slug updatedAt'),
    ]);

    const baseUrl = (settings?.seo?.canonicalBaseUrl || 'https://example.com').replace(/\/+$/, '');
    const urls = [
      { loc: `${baseUrl}/`, type: 'home', lastmod: new Date().toISOString() },
      ...pages.map((p) => ({
        loc: `${baseUrl}/${(p.customUrl || '').replace(/^\/+/, '')}`,
        type: 'page',
        lastmod: (p.updatedAt || new Date()).toISOString(),
      })),
      ...news.map((n) => ({
        loc: `${baseUrl}/news/${(n.slug || '').replace(/^\/+/, '')}`,
        type: 'news',
        lastmod: (n.updatedAt || new Date()).toISOString(),
      })),
    ];

    res.json({ success: true, data: urls });
  } catch (err) {
    console.error('SEO error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;

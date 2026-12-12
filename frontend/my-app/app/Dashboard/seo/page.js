'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  FiTrendingUp,
  FiGlobe,
  FiLayers,
  FiFileText,
  FiEdit2,
  FiCheckCircle,
  FiAlertTriangle,
  FiRefreshCw,
  FiX,
  FiMap,
} from 'react-icons/fi';
import { useDashboard } from '../../components/DashboardContext';
import {
  getSeoOverview,
  updateGlobalSeo,
  updatePageSeo,
  updateNewsSeo,
  getSitemapPreview,
} from '../../lib/api';

function ScoreBadge({ score }) {
  const cls =
    score >= 80
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
      : score >= 50
      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${cls}`}>
      {score}/100
    </span>
  );
}

export default function SeoManagementPage() {
  const { isDark } = useDashboard();
  const [tab, setTab] = useState('pages'); // 'pages' | 'news' | 'global' | 'sitemap'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const [stats, setStats] = useState({});
  const [pages, setPages] = useState([]);
  const [news, setNews] = useState([]);
  const [siteName, setSiteName] = useState('CMS Pro Website');
  const [globalSeo, setGlobalSeo] = useState({
    defaultMetaTitle: '',
    titleSeparator: ' | ',
    defaultMetaDescription: '',
    defaultMetaKeywords: '',
    defaultOgImage: '',
    canonicalBaseUrl: '',
    robotsTxt: 'User-agent: *\nAllow: /',
    googleSiteVerification: '',
  });
  const [sitemapUrls, setSitemapUrls] = useState([]);

  const [editing, setEditing] = useState(null); // { type: 'page' | 'news', item }
  const [editForm, setEditForm] = useState({});

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadSeo = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSeoOverview();
      const d = res.data || {};
      setPages(d.pages || []);
      setNews(d.news || []);
      setStats(d.stats || {});
      setSiteName(d.siteName || 'CMS Pro Website');
      if (d.globalSeo) {
        setGlobalSeo((prev) => ({ ...prev, ...d.globalSeo }));
      }
    } catch (err) {
      showToast(err.message || 'Failed to load SEO overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getSeoOverview()
      .then((res) => {
        if (!active) return;
        const d = res.data || {};
        setPages(d.pages || []);
        setNews(d.news || []);
        setStats(d.stats || {});
        setSiteName(d.siteName || 'CMS Pro Website');
        if (d.globalSeo) {
          setGlobalSeo((prev) => ({ ...prev, ...d.globalSeo }));
        }
      })
      .catch((err) => {
        if (active) setToast(err.message || 'Failed to load SEO overview');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadSitemap = async () => {
    try {
      const res = await getSitemapPreview();
      setSitemapUrls(res.data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load sitemap preview');
    }
  };

  const openEditor = (type, item) => {
    setEditing({ type, item });
    if (type === 'page') {
      setEditForm({
        metaTitle: item.metaTitle || item.pageTitle || '',
        metaDescriptions: item.metaDescriptions || '',
        metaKeywords: item.metaKeywords || '',
        customUrl: item.customUrl || '',
        ogTitle: item.ogTitle || '',
        ogDescription: item.ogDescription || '',
        ogImage: item.ogImage || '',
        canonicalUrl: item.canonicalUrl || '',
        noIndex: Boolean(item.noIndex),
      });
    } else {
      setEditForm({
        metaTitle: item.metaTitle || item.title || '',
        metaDescription: item.metaDescription || item.excerpt || '',
        metaKeywords: item.metaKeywords || '',
        slug: item.slug || '',
        ogImage: item.ogImage || '',
        canonicalUrl: item.canonicalUrl || '',
        noIndex: Boolean(item.noIndex),
      });
    }
  };

  const handleSaveItemSeo = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.type === 'page') {
        await updatePageSeo(editing.item._id, editForm);
      } else {
        await updateNewsSeo(editing.item._id, editForm);
      }
      showToast('SEO metadata saved');
      setEditing(null);
      await loadSeo();
    } catch (err) {
      showToast(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGlobalSeo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateGlobalSeo(globalSeo);
      showToast('Global SEO settings saved');
      await loadSeo();
    } catch (err) {
      showToast(err.message || 'Failed to save global SEO');
    } finally {
      setSaving(false);
    }
  };

  const cardSurface = isDark
    ? 'bg-slate-900/75 border-white/10 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
    : 'bg-white/90 border-slate-200/80 shadow-[0_10px_30px_-12px_rgba(79,70,229,0.12)]';

  const inputClass = isDark
    ? 'bg-slate-800/75 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500';

  const previewTitle = editForm.metaTitle || editing?.item?.pageTitle || editing?.item?.title || siteName;
  const previewDesc =
    (editing?.type === 'page' ? editForm.metaDescriptions : editForm.metaDescription) ||
    globalSeo.defaultMetaDescription ||
    'Add a meta description between 50 and 160 characters for optimal search engine snippets.';
  const previewUrlBase = (globalSeo.canonicalBaseUrl || 'https://example.com').replace(/\/+$/, '');
  const previewSlug =
    editing?.type === 'page'
      ? `/${(editForm.customUrl || '').replace(/^\/+/, '')}`
      : `/news/${(editForm.slug || '').replace(/^\/+/, '')}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">SEO Management</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 m-0">
            Audit and optimize page meta tags, Open Graph previews, robots.txt, and sitemap URLs.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSeo}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
            isDark
              ? 'bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-800'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
          }`}
        >
          <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Audit</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Average SEO Score', value: `${stats.avgScore ?? 100}%`, icon: FiTrendingUp, color: 'from-emerald-500 to-teal-600' },
          { label: 'Indexed Pages', value: stats.totalPages ?? 0, icon: FiLayers, color: 'from-blue-500 to-indigo-600' },
          { label: 'Missing Page Meta Desc', value: stats.pagesMissingMetaDesc ?? 0, icon: FiAlertTriangle, color: 'from-amber-500 to-orange-500' },
          { label: 'No-Index Entries', value: stats.noIndexCount ?? 0, icon: FiGlobe, color: 'from-purple-500 to-fuchsia-600' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`rounded-[16px] border p-4 ${cardSurface}`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} text-white flex items-center justify-center shadow-md`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-extrabold m-0">{card.value}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{card.label}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Card */}
      <div className={`rounded-[18px] border p-5 space-y-5 ${cardSurface}`}>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/70 dark:border-white/10 pb-3">
          {[
            { key: 'pages', label: `Pages SEO (${pages.length})`, icon: FiLayers },
            { key: 'news', label: `News SEO (${news.length})`, icon: FiFileText },
            { key: 'global', label: 'Global Defaults & Robots', icon: FiGlobe },
            { key: 'sitemap', label: 'Sitemap Preview', icon: FiMap },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  if (t.key === 'sitemap') loadSitemap();
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  tab === t.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : tab === 'pages' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Page</th>
                  <th className="py-2.5 px-3">URL Slug</th>
                  <th className="py-2.5 px-3">SEO Score</th>
                  <th className="py-2.5 px-3">Audit Issues</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 text-xs sm:text-sm">
                {pages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      No pages found. Create pages in the Pages module first.
                    </td>
                  </tr>
                ) : (
                  pages.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 px-3">
                        <p className="font-semibold m-0">{p.metaTitle || p.pageTitle || p.pageHeading}</p>
                        <p className="text-[11px] text-slate-400 m-0 truncate max-w-xs">
                          {p.metaDescriptions || 'No meta description'}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-xs text-indigo-600 dark:text-indigo-400">/{p.customUrl}</td>
                      <td className="py-3 px-3">
                        <ScoreBadge score={p.seoAudit?.score ?? 0} />
                      </td>
                      <td className="py-3 px-3">
                        {p.seoAudit?.issues?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {p.seoAudit.issues.map((issue) => (
                              <span
                                key={issue}
                                className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px]"
                              >
                                {issue}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-semibold">
                            <FiCheckCircle className="w-3.5 h-3.5" /> Optimized
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditor('page', p)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" /> Edit SEO
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : tab === 'news' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Article</th>
                  <th className="py-2.5 px-3">Slug</th>
                  <th className="py-2.5 px-3">SEO Score</th>
                  <th className="py-2.5 px-3">Audit Issues</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 text-xs sm:text-sm">
                {news.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      No news articles found.
                    </td>
                  </tr>
                ) : (
                  news.map((n) => (
                    <tr key={n._id}>
                      <td className="py-3 px-3">
                        <p className="font-semibold m-0">{n.metaTitle || n.title}</p>
                        <p className="text-[11px] text-slate-400 m-0 truncate max-w-xs">
                          {n.metaDescription || n.excerpt || 'No meta description'}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-xs text-indigo-600 dark:text-indigo-400">/news/{n.slug}</td>
                      <td className="py-3 px-3">
                        <ScoreBadge score={n.seoAudit?.score ?? 0} />
                      </td>
                      <td className="py-3 px-3">
                        {n.seoAudit?.issues?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {n.seoAudit.issues.map((issue) => (
                              <span
                                key={issue}
                                className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px]"
                              >
                                {issue}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-semibold">
                            <FiCheckCircle className="w-3.5 h-3.5" /> Optimized
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditor('news', n)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" /> Edit SEO
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : tab === 'global' ? (
          <form onSubmit={handleSaveGlobalSeo} className="space-y-4 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Default Meta Title</label>
                <input
                  type="text"
                  value={globalSeo.defaultMetaTitle || ''}
                  onChange={(e) => setGlobalSeo((p) => ({ ...p, defaultMetaTitle: e.target.value }))}
                  placeholder="CMS Pro — Official Website"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Title Separator</label>
                <input
                  type="text"
                  value={globalSeo.titleSeparator || ''}
                  onChange={(e) => setGlobalSeo((p) => ({ ...p, titleSeparator: e.target.value }))}
                  placeholder=" | "
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Default Meta Description</label>
              <textarea
                rows={3}
                value={globalSeo.defaultMetaDescription || ''}
                onChange={(e) => setGlobalSeo((p) => ({ ...p, defaultMetaDescription: e.target.value }))}
                placeholder="Default search snippet description..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Default Keywords</label>
                <input
                  type="text"
                  value={globalSeo.defaultMetaKeywords || ''}
                  onChange={(e) => setGlobalSeo((p) => ({ ...p, defaultMetaKeywords: e.target.value }))}
                  placeholder="education, portal, news"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Canonical Base URL</label>
                <input
                  type="url"
                  value={globalSeo.canonicalBaseUrl || ''}
                  onChange={(e) => setGlobalSeo((p) => ({ ...p, canonicalBaseUrl: e.target.value }))}
                  placeholder="https://yourdomain.com"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Default Open Graph Image URL</label>
                <input
                  type="text"
                  value={globalSeo.defaultOgImage || ''}
                  onChange={(e) => setGlobalSeo((p) => ({ ...p, defaultOgImage: e.target.value }))}
                  placeholder="https://res.cloudinary.com/..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Google Site Verification Code</label>
                <input
                  type="text"
                  value={globalSeo.googleSiteVerification || ''}
                  onChange={(e) => setGlobalSeo((p) => ({ ...p, googleSiteVerification: e.target.value }))}
                  placeholder="google-site-verification token"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">robots.txt Rules</label>
              <textarea
                rows={4}
                value={globalSeo.robotsTxt || ''}
                onChange={(e) => setGlobalSeo((p) => ({ ...p, robotsTxt: e.target.value }))}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputClass}`}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/25 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Global SEO Settings'}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
              Active, indexable URLs included in the generated XML sitemap:
            </p>
            <div className="divide-y divide-slate-200/70 dark:divide-white/10 rounded-xl border border-slate-200/70 dark:border-white/10">
              {sitemapUrls.map((u) => (
                <div key={u.loc} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 truncate">{u.loc}</span>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 uppercase text-[10px] font-bold">
                      {u.type}
                    </span>
                    <span className="text-slate-400">{new Date(u.lastmod).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Item SEO Modal with Live SERP Preview */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl border p-6 space-y-5 my-8 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold m-0">
                Edit {editing.type === 'page' ? 'Page' : 'News'} SEO
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Live Google SERP Preview */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/60 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Google SERP Snippet Preview
              </span>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 m-0 truncate">
                {previewUrlBase}{previewSlug}
              </p>
              <p className="text-base font-semibold text-blue-700 dark:text-blue-400 m-0 truncate">
                {previewTitle}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 m-0 line-clamp-2">
                {previewDesc}
              </p>
            </div>

            <form onSubmit={handleSaveItemSeo} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <label>Meta Title</label>
                    <span className="text-slate-400">{(editForm.metaTitle || '').length}/65</span>
                  </div>
                  <input
                    type="text"
                    value={editForm.metaTitle || ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, metaTitle: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {editing.type === 'page' ? 'Custom URL Slug' : 'Article Slug'}
                  </label>
                  <input
                    type="text"
                    value={editing.type === 'page' ? editForm.customUrl || '' : editForm.slug || ''}
                    onChange={(e) =>
                      setEditForm((p) => ({
                        ...p,
                        [editing.type === 'page' ? 'customUrl' : 'slug']: e.target.value,
                      }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <label>Meta Description</label>
                  <span className="text-slate-400">
                    {((editing.type === 'page' ? editForm.metaDescriptions : editForm.metaDescription) || '').length}/160
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={editing.type === 'page' ? editForm.metaDescriptions || '' : editForm.metaDescription || ''}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      [editing.type === 'page' ? 'metaDescriptions' : 'metaDescription']: e.target.value,
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Meta Keywords</label>
                  <input
                    type="text"
                    value={editForm.metaKeywords || ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, metaKeywords: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Canonical URL</label>
                  <input
                    type="text"
                    value={editForm.canonicalUrl || ''}
                    onChange={(e) => setEditForm((p) => ({ ...p, canonicalUrl: e.target.value }))}
                    placeholder="Optional override URL"
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">OG Image URL</label>
                <input
                  type="text"
                  value={editForm.ogImage || ''}
                  onChange={(e) => setEditForm((p) => ({ ...p, ogImage: e.target.value }))}
                  placeholder="https://res.cloudinary.com/..."
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${inputClass}`}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editForm.noIndex)}
                  onChange={(e) => setEditForm((p) => ({ ...p, noIndex: e.target.checked }))}
                />
                <span>Exclude from search engines (noindex)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save SEO Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}

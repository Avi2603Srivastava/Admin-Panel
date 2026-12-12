'use client';

/*
  =============================================================================
  OLD IMPLEMENTATION (PRESERVED FOR REFERENCE):
  =============================================================================
  'use client';
  import { useEffect, useState } from 'react';
  import Link from 'next/link';
  import { getNews, getPages } from '../lib/api.js';

  export default function DashboardPage() {
    const [news, setNews] = useState([]);
    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const token = localStorage.getItem("token");
      if (!token) {
        router.replace("/Login");
        return;
      }
      Promise.all([getNews(), getPages()])
        .then(([n, p]) => { setNews(n); setPages(p); })
        .finally(() => setLoading(false));
    }, []);
    ...
  }
  =============================================================================
*/

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  FiBarChart2,
  FiFileText,
  FiLayers,
  FiMenu,
  FiSliders,
  FiVideo,
  FiImage,
  FiMessageSquare,
  FiArrowRight,
  FiPlus,
  FiUpload,
  FiRefreshCw,
  FiAlertCircle,
  FiClock,
  FiGlobe,
  FiCode,
  FiSettings,
  FiZap,
  FiActivity,
  FiFolder,
  FiTrendingUp,
  FiMail,
  FiUsers,
} from 'react-icons/fi';
import { useDashboard } from '../components/DashboardContext';
import { getDashboardStats, getRecentActivities } from '../lib/api';

const STAT_DEFINITIONS = [
  {
    key: 'totalPages',
    fallbackKey: 'pages',
    label: 'Total Pages',
    href: '/Dashboard/pages',
    icon: FiLayers,
    iconBg: 'from-blue-500 to-indigo-600',
    tint: 'text-blue-600 dark:text-blue-400',
    pillBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  {
    key: 'totalNews',
    fallbackKey: 'news',
    label: 'Total News',
    href: '/Dashboard/news',
    icon: FiFileText,
    iconBg: 'from-indigo-500 to-violet-600',
    tint: 'text-indigo-600 dark:text-indigo-400',
    pillBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  },
  {
    key: 'totalMenus',
    fallbackKey: 'menus',
    label: 'Total Menu Items',
    href: '/Dashboard/menu',
    icon: FiMenu,
    iconBg: 'from-amber-500 to-orange-500',
    tint: 'text-amber-600 dark:text-amber-400',
    pillBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  {
    key: 'totalSliders',
    fallbackKey: 'sliders',
    label: 'Total Sliders',
    href: '/Dashboard/sliders',
    icon: FiSliders,
    iconBg: 'from-purple-500 to-fuchsia-600',
    tint: 'text-purple-600 dark:text-purple-400',
    pillBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
  },
  {
    key: 'totalImages',
    fallbackKey: 'images',
    label: 'Total Images',
    href: '/Dashboard/image-gallery',
    icon: FiImage,
    iconBg: 'from-cyan-500 to-blue-600',
    tint: 'text-cyan-600 dark:text-cyan-400',
    pillBg: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
  },
  {
    key: 'totalVideos',
    fallbackKey: 'videos',
    label: 'Total Videos',
    href: '/Dashboard/video-gallery',
    icon: FiVideo,
    iconBg: 'from-emerald-500 to-teal-600',
    tint: 'text-emerald-600 dark:text-emerald-400',
    pillBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  {
    key: 'totalPopups',
    fallbackKey: 'popups',
    label: 'Total Popups',
    href: '/Dashboard/popup',
    icon: FiMessageSquare,
    iconBg: 'from-rose-500 to-pink-600',
    tint: 'text-rose-600 dark:text-rose-400',
    pillBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  {
    key: 'totalContacts',
    fallbackKey: 'contacts',
    label: 'Contact Inquiries',
    href: '/Dashboard/contacts',
    icon: FiMail,
    iconBg: 'from-sky-500 to-indigo-600',
    tint: 'text-sky-600 dark:text-sky-400',
    pillBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
];

const WEBSITE_MODULES = [
  {
    title: 'Overview',
    description: 'Check live database counts and recent updates.',
    href: '/Dashboard',
    icon: FiBarChart2,
    iconBg: 'from-blue-500 to-blue-600',
    accentWave: 'from-blue-500/10 via-indigo-500/5 to-transparent',
  },
  {
    title: 'News',
    description: 'Manage latest news articles and announcements.',
    href: '/Dashboard/news',
    icon: FiFileText,
    iconBg: 'from-indigo-500 to-violet-600',
    accentWave: 'from-indigo-500/10 via-violet-500/5 to-transparent',
  },
  {
    title: 'Pages',
    description: 'Add, edit, and publish website pages.',
    href: '/Dashboard/pages',
    icon: FiLayers,
    iconBg: 'from-emerald-500 to-teal-600',
    accentWave: 'from-emerald-500/10 via-teal-500/5 to-transparent',
  },
  {
    title: 'Menu',
    description: 'Manage navigation menu items and hierarchy.',
    href: '/Dashboard/menu',
    icon: FiMenu,
    iconBg: 'from-amber-500 to-orange-500',
    accentWave: 'from-amber-500/10 via-orange-500/5 to-transparent',
  },
  {
    title: 'Slider',
    description: 'Update homepage hero slider banners.',
    href: '/Dashboard/sliders',
    icon: FiSliders,
    iconBg: 'from-purple-500 to-fuchsia-600',
    accentWave: 'from-purple-500/10 via-fuchsia-500/5 to-transparent',
  },
  {
    title: 'Video Gallery',
    description: 'Manage video gallery content and thumbnails.',
    href: '/Dashboard/video-gallery',
    icon: FiVideo,
    iconBg: 'from-teal-500 to-emerald-600',
    accentWave: 'from-teal-500/10 via-emerald-500/5 to-transparent',
  },
  {
    title: 'Image Gallery',
    description: 'Manage image gallery photos and albums.',
    href: '/Dashboard/image-gallery',
    icon: FiImage,
    iconBg: 'from-sky-500 to-blue-600',
    accentWave: 'from-sky-500/10 via-blue-500/5 to-transparent',
  },
  {
    title: 'Popup',
    description: 'Create and manage website announcement popups.',
    href: '/Dashboard/popup',
    icon: FiMessageSquare,
    iconBg: 'from-violet-500 to-indigo-600',
    accentWave: 'from-violet-500/10 via-indigo-500/5 to-transparent',
  },
  {
    title: 'Media Library',
    description: 'Upload, organize, and reuse images & files on Cloudinary.',
    href: '/Dashboard/media-library',
    icon: FiFolder,
    iconBg: 'from-cyan-500 to-blue-600',
    accentWave: 'from-cyan-500/10 via-blue-500/5 to-transparent',
  },
  {
    title: 'SEO Management',
    description: 'Optimize global, page, and news metadata & SERP previews.',
    href: '/Dashboard/seo',
    icon: FiTrendingUp,
    iconBg: 'from-emerald-500 to-green-600',
    accentWave: 'from-emerald-500/10 via-green-500/5 to-transparent',
  },
  {
    title: 'Contacts',
    description: 'Track, filter, and respond to visitor contact inquiries.',
    href: '/Dashboard/contacts',
    icon: FiMail,
    iconBg: 'from-rose-500 to-orange-500',
    accentWave: 'from-rose-500/10 via-orange-500/5 to-transparent',
  },
  {
    title: 'Website Settings',
    description: 'Configure branding, contact info, social links & maintenance.',
    href: '/Dashboard/settings',
    icon: FiSettings,
    iconBg: 'from-slate-600 to-indigo-600',
    accentWave: 'from-slate-500/10 via-indigo-500/5 to-transparent',
  },
  {
    title: 'Admins & RBAC',
    description: 'Manage administrator accounts, roles, and module permissions.',
    href: '/Dashboard/admins',
    icon: FiUsers,
    iconBg: 'from-indigo-600 to-purple-600',
    accentWave: 'from-indigo-500/10 via-purple-500/5 to-transparent',
  },
  {
    title: 'Activity Logs',
    description: 'Audit login events and CMS content changes in real time.',
    href: '/Dashboard/activity-logs',
    icon: FiClock,
    iconBg: 'from-amber-500 to-rose-500',
    accentWave: 'from-amber-500/10 via-rose-500/5 to-transparent',
  },
];

const QUICK_ACTIONS = [
  {
    label: 'Add News',
    href: '/Dashboard/news/add',
    icon: FiPlus,
    gradient: 'from-blue-600 to-blue-500 shadow-blue-500/30',
  },
  {
    label: 'Create Page',
    href: '/Dashboard/pages/add',
    icon: FiFileText,
    gradient: 'from-indigo-600 to-violet-600 shadow-indigo-500/30',
  },
  {
    label: 'Add Slider',
    href: '/Dashboard/sliders/add',
    icon: FiSliders,
    gradient: 'from-purple-600 to-fuchsia-600 shadow-purple-500/30',
  },
  {
    label: 'Upload Image',
    href: '/Dashboard/image-gallery/add',
    icon: FiUpload,
    gradient: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
  },
];

function getActivityMeta(moduleOrCategory = '') {
  const key = moduleOrCategory.toLowerCase();
  if (key.includes('news')) return { icon: FiFileText, color: 'text-blue-500 bg-blue-500/15', dot: 'bg-blue-500' };
  if (key.includes('page')) return { icon: FiLayers, color: 'text-emerald-500 bg-emerald-500/15', dot: 'bg-emerald-500' };
  if (key.includes('slider')) return { icon: FiSliders, color: 'text-purple-500 bg-purple-500/15', dot: 'bg-purple-500' };
  if (key.includes('image')) return { icon: FiImage, color: 'text-cyan-500 bg-cyan-500/15', dot: 'bg-cyan-500' };
  if (key.includes('video')) return { icon: FiVideo, color: 'text-teal-500 bg-teal-500/15', dot: 'bg-teal-500' };
  if (key.includes('menu')) return { icon: FiMenu, color: 'text-amber-500 bg-amber-500/15', dot: 'bg-amber-500' };
  if (key.includes('popup')) return { icon: FiMessageSquare, color: 'text-rose-500 bg-rose-500/15', dot: 'bg-rose-500' };
  return { icon: FiActivity, color: 'text-indigo-500 bg-indigo-500/15', dot: 'bg-indigo-500' };
}

function formatActivityDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DashboardPage() {
  const { admin, adminLoading, isDark } = useDashboard();

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState('');

  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setStatsLoading(true);
    setActivityLoading(true);
    setStatsError('');
    setActivityError('');

    const [statsResult, activityResult] = await Promise.allSettled([
      getDashboardStats(),
      getRecentActivities(5, 1),
    ]);

    if (statsResult.status === 'fulfilled') {
      setStats(statsResult.value);
    } else {
      setStats(null);
      setStatsError(statsResult.reason?.message || 'Failed to load database statistics.');
    }
    setStatsLoading(false);

    if (activityResult.status === 'fulfilled') {
      const items = Array.isArray(activityResult.value?.data) ? activityResult.value.data : [];
      setActivities(items.slice(0, 5));
    } else {
      setActivities([]);
      setActivityError(activityResult.reason?.message || 'Failed to load recent activities.');
    }
    setActivityLoading(false);

    if (isManual) setRefreshing(false);
  }, []);

  useEffect(() => {
    let active = true;

    Promise.allSettled([getDashboardStats(), getRecentActivities(5, 1)]).then(
      ([statsResult, activityResult]) => {
        if (!active) return;

        if (statsResult.status === 'fulfilled') {
          setStats(statsResult.value);
          setStatsError('');
        } else {
          setStats(null);
          setStatsError(statsResult.reason?.message || 'Failed to load database statistics.');
        }
        setStatsLoading(false);

        if (activityResult.status === 'fulfilled') {
          const items = Array.isArray(activityResult.value?.data) ? activityResult.value.data : [];
          setActivities(items.slice(0, 5));
          setActivityError('');
        } else {
          setActivities([]);
          setActivityError(activityResult.reason?.message || 'Failed to load recent activities.');
        }
        setActivityLoading(false);
      }
    );

    const handleFocus = () => {
      fetchDashboardData();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchDashboardData]);

  const adminDisplayName =
    admin?.name ||
    [admin?.firstName, admin?.lastName].filter(Boolean).join(' ').trim();

  const cardSurface = isDark
    ? 'bg-slate-900/70 border-white/10 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
    : 'bg-white/90 border-white/90 shadow-[0_10px_30px_-12px_rgba(79,70,229,0.12)]';

  return (
    <div className="space-y-7 pb-6">
      {/* ── 1. Welcome Hero Banner ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-[18px] bg-gradient-to-r from-[#1d4ed8] via-[#3730a3] to-[#6366f1] p-6 sm:p-8 text-white shadow-xl shadow-indigo-600/20">
        {/* Ambient Glow Orbs */}
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-blue-300/20 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 backdrop-blur-md border border-white/20 text-blue-50">
              <FiZap className="w-3.5 h-3.5 text-amber-300" />
              Welcome Back!
            </span>

            {adminLoading ? (
              <div className="h-10 w-72 max-w-full rounded-xl bg-white/20 animate-pulse" />
            ) : (
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white m-0 leading-tight">
                Welcome Back{adminDisplayName ? `, ${adminDisplayName}` : ''}!
              </h1>
            )}

            <p className="text-sm sm:text-[15px] text-blue-100/90 max-w-xl leading-relaxed m-0">
              Manage your website content with ease. Monitor live MongoDB statistics and access every CMS module from one unified workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  document.getElementById('stats-overview')?.scrollIntoView({ behavior: 'smooth' });
                  fetchDashboardData(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-xs sm:text-sm shadow-lg shadow-black/15 hover:bg-blue-50 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <FiBarChart2 className="w-4 h-4" />
                <span>View Overview</span>
                <FiArrowRight className="w-4 h-4" />
              </button>

              <Link
                href="/Dashboard/pages"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-semibold text-xs sm:text-sm transition-all duration-200 hover:-translate-y-0.5 no-underline"
              >
                <span>Manage Website</span>
              </Link>
            </div>
          </div>

          {/* Minimal 3D Decorative CSS Illustration */}
          <div className="hidden lg:flex lg:col-span-5 justify-end items-center pr-2">
            <div className="relative w-72 h-44 animate-float-slow">
              {/* Floating Gear Badge */}
              <div className="absolute -top-3 left-2 w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-300/90 to-purple-500/90 backdrop-blur-xl border border-white/40 shadow-xl flex items-center justify-center">
                <FiSettings className="w-6 h-6 text-white" />
              </div>

              {/* Floating Code Pill */}
              <div className="absolute bottom-4 -left-4 px-3 py-2 rounded-xl bg-white/15 backdrop-blur-xl border border-white/30 shadow-lg flex items-center gap-1.5">
                <FiCode className="w-4 h-4 text-cyan-200" />
                <span className="text-[11px] font-bold tracking-wide text-white">CMS</span>
              </div>

              {/* Floating Globe Badge */}
              <div className="absolute top-8 -right-3 w-12 h-12 rounded-full bg-white/15 backdrop-blur-xl border border-white/30 shadow-lg flex items-center justify-center">
                <FiGlobe className="w-6 h-6 text-blue-100" />
              </div>

              {/* Minimal 3D Glassmorphic Screen */}
              <div className="mx-auto mt-3 w-56 h-36 rounded-2xl bg-slate-900/55 backdrop-blur-2xl border border-white/30 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] p-3 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span className="w-2 h-2 rounded-full bg-amber-300" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>
                  <div className="h-2 w-16 rounded-full bg-white/25" />
                </div>

                <div className="grid grid-cols-12 gap-2 flex-1 mt-2.5">
                  <div className="col-span-7 rounded-xl bg-gradient-to-br from-blue-400/70 to-indigo-500/80 border border-white/20 p-2 flex flex-col justify-end">
                    <div className="w-6 h-6 rounded-lg bg-white/25 mb-1.5" />
                    <div className="h-2 w-14 rounded-full bg-white/60" />
                  </div>
                  <div className="col-span-5 flex flex-col gap-1.5">
                    <div className="flex-1 rounded-lg bg-white/15 border border-white/15" />
                    <div className="flex-1 rounded-lg bg-white/15 border border-white/15" />
                    <div className="h-4 rounded-lg bg-indigo-400/40 border border-white/20" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Live MongoDB Statistics ───────────────────────────────────────── */}
      <section id="stats-overview" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-5 rounded-full bg-gradient-to-b from-blue-600 to-indigo-600" />
            <h2 className="text-lg font-bold tracking-tight m-0">Live Database Statistics</h2>
          </div>

          <button
            type="button"
            onClick={() => fetchDashboardData(true)}
            disabled={statsLoading || refreshing}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all duration-200 cursor-pointer disabled:opacity-60 ${
              isDark
                ? 'bg-slate-900/70 border-white/10 text-slate-200 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <FiRefreshCw className={`w-3.5 h-3.5 ${refreshing || statsLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Counts</span>
          </button>
        </div>

        {statsError ? (
          <div
            role="alert"
            className={`rounded-[16px] border p-5 flex flex-wrap items-center justify-between gap-4 ${
              isDark
                ? 'bg-rose-950/30 border-rose-500/30 text-rose-200'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold m-0">Unable to load live statistics</p>
                <p className="text-xs opacity-85 m-0 mt-0.5">{statsError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchDashboardData(true)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STAT_DEFINITIONS.map((item) => {
              const Icon = item.icon;
              const rawValue = stats ? (stats[item.key] ?? stats[item.fallbackKey]) : undefined;

              if (statsLoading) {
                return (
                  <div
                    key={item.key}
                    className={`rounded-[16px] border p-5 backdrop-blur-xl ${cardSurface}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-7 w-14 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
                        <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`group rounded-[16px] border p-5 backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-indigo-400/50 no-underline ${cardSurface}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.iconBg} text-white flex items-center justify-center shadow-lg flex-shrink-0 transition-transform duration-200 group-hover:scale-105`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-2xl font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">
                          {typeof rawValue === 'number' ? rawValue : '—'}
                        </div>
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1.5 truncate">
                          {item.label}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex-shrink-0 ${item.pillBg}`}
                    >
                      Live
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* ── 3. Website Management (8 Feature Cards) ──────────────────────────── */}
      <section id="website-management" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-5 rounded-full bg-gradient-to-b from-blue-600 to-indigo-600" />
            <h2 className="text-lg font-bold tracking-tight m-0">Website Management</h2>
          </div>

          <Link
            href="/Dashboard/pages"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold no-underline transition-colors ${
              isDark
                ? 'bg-slate-900/70 border-white/10 text-slate-200 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <span>Open Pages</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WEBSITE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.title}
                href={mod.href}
                className={`group relative overflow-hidden rounded-[16px] border p-5 backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-indigo-400/60 no-underline ${cardSurface}`}
              >
                {/* Subtle diagonal gradient accent */}
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${mod.accentWave} opacity-80 group-hover:opacity-100 transition-opacity`}
                />

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${mod.iconBg} text-white flex items-center justify-center shadow-md flex-shrink-0 transition-transform duration-200 group-hover:scale-105`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white m-0">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0 leading-relaxed line-clamp-2">
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  <FiArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-1 transition-all flex-shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── 4. Bottom Grid: Recent Activity + Quick Actions ──────────────────── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Activity (Latest 5) */}
        <div className={`lg:col-span-7 rounded-[18px] border p-5 sm:p-6 backdrop-blur-xl ${cardSurface}`}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-1 h-5 rounded-full bg-gradient-to-b from-blue-600 to-indigo-600" />
              <h2 className="text-base sm:text-lg font-bold tracking-tight m-0">Recent Activity</h2>
            </div>

            <Link
              href="/Dashboard/activity-logs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline no-underline"
            >
              <span>View All</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {activityLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse"
                />
              ))}
            </div>
          ) : activityError ? (
            <div
              role="alert"
              className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                isDark
                  ? 'bg-rose-950/30 border-rose-500/30 text-rose-200'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{activityError}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchDashboardData(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : activities.length === 0 ? (
            <div className="py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
                <FiClock className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 m-0">
                No recent activity yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 m-0">
                Activity records saved in MongoDB will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/10">
              {activities.map((item) => {
                const moduleName = item.module || item.category || 'CMS';
                const meta = getActivityMeta(moduleName);
                const ActivityIcon = meta.icon;
                const description = item.description || item.title || 'Activity recorded';
                const actor = item.adminName || '—';

                return (
                  <div
                    key={item._id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${meta.color}`}>
                        <ActivityIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate m-0">
                          {item.title && item.description ? `${item.title} — ${item.description}` : description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400">
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                            {moduleName}
                          </span>
                          <span>•</span>
                          <span>by {actor}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
                      {formatActivityDate(item.date || item.createdAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className={`lg:col-span-5 rounded-[18px] border p-5 sm:p-6 backdrop-blur-xl flex flex-col justify-between ${cardSurface}`}>
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <FiZap className="w-4 h-4 text-indigo-500" />
              <h2 className="text-base sm:text-lg font-bold tracking-tight m-0">Quick Actions</h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Jump directly to content creation across your most-used CMS modules.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className={`group flex flex-col items-center justify-center gap-2 p-4 rounded-[14px] bg-gradient-to-br ${action.gradient} text-white font-semibold text-xs sm:text-sm shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 no-underline`}
                >
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center transition-transform duration-200 group-hover:scale-110">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span>{action.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

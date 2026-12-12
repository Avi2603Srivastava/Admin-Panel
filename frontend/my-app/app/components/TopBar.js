'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FiMenu,
  FiSearch,
  FiBell,
  FiChevronDown,
  FiSettings,
  FiClock,
  FiLogOut,
  FiArrowRight,
} from 'react-icons/fi';
import ThemeToggle from './auth/ThemeToggle';
import AdminAvatar from './AdminAvatar';
import { useDashboard } from './DashboardContext';
import { SIDEBAR_MODULES } from './SideBar';
import { getRecentActivities } from '../lib/api';

const QUICK_SEARCH_ITEMS = [
  ...SIDEBAR_MODULES.map((m) => ({
    label: m.label,
    href: m.href,
    category: 'Module',
  })),
  { label: 'Add News Article', href: '/Dashboard/news/add', category: 'Quick Action' },
  { label: 'Create Web Page', href: '/Dashboard/pages/add', category: 'Quick Action' },
  { label: 'Add Homepage Slider', href: '/Dashboard/sliders/add', category: 'Quick Action' },
  { label: 'Upload Gallery Image', href: '/Dashboard/image-gallery/add', category: 'Quick Action' },
  { label: 'Media Library', href: '/Dashboard/media-library', category: 'CMS' },
  { label: 'SEO Management', href: '/Dashboard/seo', category: 'CMS' },
  { label: 'Contact Inquiries', href: '/Dashboard/contacts', category: 'CMS' },
  { label: 'Admins & RBAC', href: '/Dashboard/admins', category: 'Account' },
  { label: 'Settings & Website Config', href: '/Dashboard/settings', category: 'Account' },
  { label: 'Activity Logs', href: '/Dashboard/activity-logs', category: 'Account' },
];

export default function TopBar({ onOpenMobileSidebar }) {
  const router = useRouter();
  const { admin, adminLoading, logout, isDark, toggleTheme } = useDashboard();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchInputRef = useRef(null);

  const displayName =
    admin?.name ||
    [admin?.firstName, admin?.lastName].filter(Boolean).join(' ').trim();

  // Ctrl+K / Cmd+K shortcut for search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Outside click closes popovers
  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Fetch real recent activity entries when notification bell opens
  const handleToggleNotif = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setProfileOpen(false);
    if (next) {
      setNotifLoading(true);
      try {
        const res = await getRecentActivities(5, 1);
        setNotifications(Array.isArray(res?.data) ? res.data : []);
      } catch {
        setNotifications([]);
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const filteredSearch = searchQuery.trim()
    ? QUICK_SEARCH_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : QUICK_SEARCH_ITEMS.slice(0, 6);

  return (
    <header
      className={`sticky top-0 z-30 h-[68px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 backdrop-blur-xl border-b transition-colors duration-300 ${
        isDark
          ? 'bg-slate-900/75 border-white/10 text-slate-100'
          : 'bg-white/75 border-slate-200/80 text-slate-900'
      }`}
    >
      {/* Left: Mobile drawer trigger + Search bar */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className={`lg:hidden flex items-center justify-center w-10 h-10 rounded-xl border transition-colors cursor-pointer ${
            isDark
              ? 'bg-slate-800/80 border-white/10 text-slate-200 hover:bg-slate-800'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FiMenu className="w-5 h-5" />
        </button>

        {/* Search Input with quick jump dropdown */}
        <div ref={searchRef} className="relative flex-1">
          <div
            className={`flex items-center gap-2.5 px-3.5 h-10 rounded-2xl border transition-all duration-200 ${
              isDark
                ? 'bg-slate-800/70 border-white/10 focus-within:border-indigo-500/70'
                : 'bg-slate-100/80 border-slate-200/80 focus-within:bg-white focus-within:border-indigo-400 focus-within:shadow-sm'
            }`}
          >
            <FiSearch className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search modules..."
              className={`w-full bg-transparent text-xs sm:text-sm outline-none border-none ${
                isDark
                  ? 'text-slate-100 placeholder:text-slate-500'
                  : 'text-slate-800 placeholder:text-slate-400'
              }`}
            />
            <span
              className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide ${
                isDark ? 'bg-slate-700/80 text-slate-400' : 'bg-white text-slate-400 border border-slate-200'
              }`}
            >
              Ctrl K
            </span>
          </div>

          {searchOpen && (
            <div
              className={`absolute left-0 right-0 mt-2 rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden z-50 ${
                isDark
                  ? 'bg-slate-900/95 border-white/10'
                  : 'bg-white/95 border-slate-200'
              }`}
            >
              {filteredSearch.length === 0 ? (
                <div className="px-4 py-4 text-xs text-slate-400 text-center">
                  No matching modules found.
                </div>
              ) : (
                <div className="py-1.5 max-h-72 overflow-y-auto">
                  {filteredSearch.map((item) => (
                    <button
                      key={item.href + item.label}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        router.push(item.href);
                      }}
                      className={`w-full px-4 py-2.5 flex items-center justify-between text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                        isDark
                          ? 'text-slate-200 hover:bg-white/[0.06]'
                          : 'text-slate-700 hover:bg-indigo-50/70'
                      }`}
                    >
                      <span className="font-medium">{item.label}</span>
                      <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        {item.category}
                        <FiArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Theme Toggle + Notifications + Admin Profile Dropdown */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <ThemeToggle isDark={isDark} toggleTheme={toggleTheme} />

        {/* Notification Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={handleToggleNotif}
            aria-label="Notifications"
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-all duration-200 cursor-pointer ${
              isDark
                ? 'bg-slate-800/75 border-white/10 text-slate-200 hover:bg-slate-800'
                : 'bg-white/90 border-slate-200/90 text-slate-600 hover:bg-slate-50 shadow-sm'
            }`}
          >
            <FiBell className="w-[18px] h-[18px]" />
            {notifications.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>

          {notifOpen && (
            <div
              className={`absolute right-0 mt-2.5 w-80 rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden z-50 ${
                isDark
                  ? 'bg-slate-900/95 border-white/10 text-slate-100'
                  : 'bg-white/95 border-slate-200 text-slate-900'
              }`}
            >
              <div className="px-4 py-3 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between">
                <span className="text-sm font-bold">Notifications</span>
                <Link
                  href="/Dashboard/activity-logs"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 no-underline hover:underline"
                >
                  Activity Logs
                </Link>
              </div>
              <div className="max-h-72 overflow-y-auto p-2">
                {notifLoading ? (
                  <div className="space-y-2 p-2">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-10 rounded-xl bg-slate-200/60 dark:bg-slate-800 animate-pulse" />
                    ))}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-8 px-4 text-center">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 m-0">
                      No recent notifications found.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item._id}
                      className={`px-3 py-2.5 rounded-xl text-xs transition-colors ${
                        isDark ? 'hover:bg-white/[0.05]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <p className="font-semibold m-0 truncate">{item.title || item.description}</p>
                      <p className="text-[11px] text-slate-400 m-0 mt-0.5">
                        {item.module || item.category || 'CMS'} •{' '}
                        {new Date(item.date || item.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Admin Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-label="Admin profile menu"
            className={`flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border transition-all duration-200 cursor-pointer ${
              isDark
                ? 'bg-slate-800/80 border-white/10 hover:border-indigo-500/50 text-slate-100'
                : 'bg-white/95 border-slate-200/90 hover:border-indigo-300 text-slate-800 shadow-sm'
            }`}
          >
            {adminLoading ? (
              <>
                <div className="w-8 h-8 rounded-full bg-slate-300 dark:bg-slate-700 animate-pulse" />
                <div className="hidden sm:block w-20 h-3 rounded bg-slate-300 dark:bg-slate-700 animate-pulse" />
              </>
            ) : (
              <>
                <AdminAvatar
                  name={displayName}
                  profileImage={admin?.profileImage}
                  sizeClass="w-8 h-8"
                  textClass="text-xs"
                />
                <span className="hidden sm:block text-xs sm:text-[13px] font-semibold max-w-[130px] truncate">
                  {displayName || admin?.email || 'Admin'}
                </span>
                <FiChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </>
            )}
          </button>

          {profileOpen && (
            <div
              className={`absolute right-0 mt-2.5 w-60 rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden z-50 ${
                isDark
                  ? 'bg-slate-900/95 border-white/10 text-slate-100'
                  : 'bg-white/95 border-slate-200 text-slate-900'
              }`}
            >
              <div className="px-4 py-3 border-b border-slate-200/70 dark:border-white/10">
                <p className="text-sm font-bold truncate m-0">
                  {displayName || 'Administrator'}
                </p>
                {admin?.email && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate m-0 mt-0.5">
                    {admin.email}
                  </p>
                )}
                {admin?.role && (
                  <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                    {admin.role}
                  </span>
                )}
              </div>

              <div className="p-1.5 space-y-0.5">
                <Link
                  href="/Dashboard/settings"
                  onClick={() => setProfileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium no-underline transition-colors ${
                    isDark
                      ? 'text-slate-200 hover:bg-white/[0.06]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <FiSettings className="w-4 h-4 text-indigo-500" />
                  <span>Profile Settings</span>
                </Link>

                <Link
                  href="/Dashboard/activity-logs"
                  onClick={() => setProfileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium no-underline transition-colors ${
                    isDark
                      ? 'text-slate-200 hover:bg-white/[0.06]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <FiClock className="w-4 h-4 text-blue-500" />
                  <span>Activity Logs</span>
                </Link>

                <div className="my-1 border-t border-slate-200/70 dark:border-white/10" />

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <FiLogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

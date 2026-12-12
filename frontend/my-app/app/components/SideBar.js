'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FiHome,
  FiFileText,
  FiLayers,
  FiMenu,
  FiSliders,
  FiVideo,
  FiImage,
  FiMessageSquare,
  FiFolder,
  FiTrendingUp,
  FiMail,
  FiUsers,
  FiSettings,
  FiClock,
  FiLogOut,
  FiChevronLeft,
  FiChevronRight,
  FiX,
} from 'react-icons/fi';
import { HiOutlineSparkles } from 'react-icons/hi2';
import AdminAvatar from './AdminAvatar';
import { useDashboard } from './DashboardContext';

export const SIDEBAR_MODULES = [
  { label: 'Overview', href: '/Dashboard', icon: FiHome, perm: 'dashboard' },
  { label: 'News', href: '/Dashboard/news', icon: FiFileText, perm: 'news' },
  { label: 'Pages', href: '/Dashboard/pages', icon: FiLayers, perm: 'pages' },
  { label: 'Menu', href: '/Dashboard/menu', icon: FiMenu, perm: 'menu' },
  { label: 'Slider', href: '/Dashboard/sliders', icon: FiSliders, perm: 'sliders' },
  { label: 'Video Gallery', href: '/Dashboard/video-gallery', icon: FiVideo, perm: 'media' },
  { label: 'Image Gallery', href: '/Dashboard/image-gallery', icon: FiImage, perm: 'media' },
  { label: 'Media Library', href: '/Dashboard/media-library', icon: FiFolder, perm: 'media' },
  { label: 'Popup', href: '/Dashboard/popup', icon: FiMessageSquare, perm: 'popup' },
  { label: 'SEO Management', href: '/Dashboard/seo', icon: FiTrendingUp, perm: 'seo' },
  { label: 'Contacts', href: '/Dashboard/contacts', icon: FiMail, perm: 'contacts' },
];

const SECONDARY_LINKS = [
  { label: 'Admins & RBAC', href: '/Dashboard/admins', icon: FiUsers, perm: 'admins', superOnlyOrPerm: true },
  { label: 'Settings', href: '/Dashboard/settings', icon: FiSettings, perm: 'settings' },
  { label: 'Activity Logs', href: '/Dashboard/activity-logs', icon: FiClock, perm: 'activity_logs' },
];

function formatRole(role) {
  if (!role) return 'Administrator';
  if (role === 'superadmin') return 'Super Admin';
  if (role === 'editor') return 'Editor';
  if (role === 'viewer') return 'Viewer';
  return 'Administrator';
}

export default function SideBar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) {
  const pathname = usePathname();
  const { admin, adminLoading, logout } = useDashboard();

  const isActive = (href) =>
    href === '/Dashboard'
      ? pathname === '/Dashboard'
      : pathname === href || pathname.startsWith(`${href}/`);

  const canAccess = (item) => {
    if (!admin) return !item.superOnlyOrPerm;
    if (admin.role === 'superadmin') return true;
    if (Array.isArray(admin.permissions) && admin.permissions.length > 0) {
      return admin.permissions.includes('*') || admin.permissions.includes(item.perm);
    }
    return !item.superOnlyOrPerm;
  };

  const visibleMainModules = SIDEBAR_MODULES.filter(canAccess);
  const visibleSecondaryLinks = SECONDARY_LINKS.filter(canAccess);

  const displayName = admin?.name || [admin?.firstName, admin?.lastName].filter(Boolean).join(' ').trim();

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 flex flex-col bg-gradient-to-b from-[#0b1120] via-[#0f172a] to-[#0a1022] text-slate-200 border-r border-white/10 shadow-2xl transition-all duration-300 ease-out ${
          collapsed ? 'lg:w-[78px]' : 'lg:w-[252px]'
        } w-[264px] ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Decorative ambient glow */}
        <div className="pointer-events-none absolute -bottom-12 -left-12 w-44 h-44 rounded-full bg-indigo-600/20 blur-3xl" />

        {/* Brand Header */}
        <div
          className={`relative flex items-center h-[68px] px-4 border-b border-white/10 ${
            collapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
          }`}
        >
          <Link
            href="/Dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 no-underline text-white overflow-hidden"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-600/30 flex-shrink-0">
              <HiOutlineSparkles className="w-5 h-5 text-white" />
            </div>
            <div className={`flex flex-col leading-tight ${collapsed ? 'lg:hidden' : ''}`}>
              <span className="font-bold text-[15px] tracking-tight text-white">CMS Pro</span>
              <span className="text-[11px] text-slate-400 font-medium">Website Management</span>
            </div>
          </Link>

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {collapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Dashboard navigation"
          className="relative flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          {visibleMainModules.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium no-underline transition-all duration-200 ${
                  collapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25'
                    : 'text-slate-300/80 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                    active ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                  }`}
                />
                <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
              </Link>
            );
          })}

          <div className="my-3 border-t border-white/10" />

          {visibleSecondaryLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium no-underline transition-all duration-200 ${
                  collapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25'
                    : 'text-slate-300/80 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                    active ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                  }`}
                />
                <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={logout}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-rose-300/90 hover:text-white hover:bg-rose-500/20 transition-all duration-200 cursor-pointer ${
              collapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <FiLogOut className="w-[18px] h-[18px] flex-shrink-0 text-rose-400 group-hover:text-rose-300" />
            <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>Logout</span>
          </button>
        </nav>

        {/* Sidebar Footer: Authenticated Admin Chip */}
        <div className="relative p-3 border-t border-white/10">
          <Link
            href="/Dashboard/settings"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 p-2 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 transition-colors no-underline ${
              collapsed ? 'lg:justify-center lg:p-1.5' : ''
            }`}
          >
            {adminLoading ? (
              <>
                <div className="w-9 h-9 rounded-full bg-slate-700/80 animate-pulse flex-shrink-0" />
                <div className={`flex-1 space-y-1.5 ${collapsed ? 'lg:hidden' : ''}`}>
                  <div className="h-3 w-24 rounded bg-slate-700/80 animate-pulse" />
                  <div className="h-2.5 w-16 rounded bg-slate-700/60 animate-pulse" />
                </div>
              </>
            ) : (
              <>
                <AdminAvatar
                  name={displayName}
                  profileImage={admin?.profileImage}
                  sizeClass="w-9 h-9"
                  textClass="text-xs"
                  ringClass="ring-2 ring-blue-400/30"
                />
                <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
                  <p className="text-[13px] font-semibold text-white truncate m-0">
                    {displayName || admin?.email || 'Admin'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate m-0">
                    {formatRole(admin?.role)}
                  </p>
                </div>
              </>
            )}
          </Link>
        </div>
      </aside>
    </>
  );
}

'use client';

/*
  =============================================================================
  OLD IMPLEMENTATION (PRESERVED FOR REFERENCE):
  =============================================================================
  'use client';
  import { useState , useEffect } from 'react';
  import Link from 'next/link';
  import { usePathname } from 'next/navigation';
  import Script from "next/script";

  const navItems = [
    { label: 'Overview',    href: '/Dashboard',           icon: '⊞' },
    { label: 'News',        href: '/Dashboard/news',      icon: '📰' },
    { label: 'Pages',       href: '/Dashboard/pages',     icon: '📄' },
    { label: 'Menu',       href: '/Dashboard/menu',     icon: '📄' },
    { label: 'Slider',       href: '/Dashboard/sliders',     icon: '📄' },
    { label: 'Video Gallery',  href: '/Dashboard/video-gallery',     icon: '📄' },
    { label: 'Image Gallery',  href: '/Dashboard/image-gallery',     icon: '📄' },
    { label: 'Popup',  href: '/Dashboard/popup',     icon: '📄' },
  ];

  export default function DashboardLayout({ children }) {
    const [collapsed, setCollapsed] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
      const token = localStorage.getItem("token");
      if (!token) { window.location.href = "/login"; }
    }, []);

    return (
      <div className={`admin-shell ${collapsed ? "collapsed" : ""}`}>
        ...
      </div>
    );
  }
  =============================================================================
*/

import { useState } from 'react';
import Script from 'next/script';
import { DashboardProvider, useDashboard } from '../components/DashboardContext';
import SideBar from '../components/SideBar';
import TopBar from '../components/TopBar';

function DashboardShell({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDark } = useDashboard();

  return (
    <div
      className={`min-h-screen flex transition-colors duration-300 ${
        isDark
          ? 'bg-[#090d16] text-slate-100'
          : 'bg-gradient-to-br from-[#f4f7fe] via-[#eef2ff]/70 to-[#f0f9ff] text-slate-900'
      }`}
    >
      <SideBar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-300 ${
          collapsed ? 'lg:pl-[78px]' : 'lg:pl-[252px]'
        }`}
      >
        <TopBar onOpenMobileSidebar={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* ============================= */}
      {/*       BOTPRESS CHATBOT        */}
      {/* ============================= */}
      <Script
        src="https://cdn.botpress.cloud/webchat/v5.0/inject.js"
        strategy="afterInteractive"
      />
      <Script
        src="https://files.bpcontent.cloud/2026/08/30/13/20260830131214-47FO7617.js"
        strategy="afterInteractive"
      />
    </div>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <DashboardProvider>
      <DashboardShell>{children}</DashboardShell>
    </DashboardProvider>
  );
}

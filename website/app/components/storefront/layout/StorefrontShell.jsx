'use client';

import { useEffect, useState } from 'react';
import { getPublicMenuTree } from '../../../services/menuService';
import { getPublicWebsiteSettings } from '../../../services/settingsService';
import AnnouncementBar from './AnnouncementBar';
import Navbar from './Navbar';
import Footer from './Footer';
import PromoPopup from '../common/PromoPopup';

export default function StorefrontShell({ children }) {
  const [settings, setSettings] = useState(null);
  const [menuTree, setMenuTree] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getPublicWebsiteSettings(), getPublicMenuTree()])
      .then(([settingsRes, menuRes]) => {
        if (!active) return;
        if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value);
        if (menuRes.status === 'fulfilled') setMenuTree(menuRes.value);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#252525] font-luxury-sans">
      <AnnouncementBar settings={settings} />
      <Navbar settings={settings} menuTree={menuTree} loading={loading} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} menuTree={menuTree} />
      <PromoPopup />
    </div>
  );
}

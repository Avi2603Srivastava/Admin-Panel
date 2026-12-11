'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { FiChevronDown, FiMenu, FiX, FiUser, FiShoppingBag } from 'react-icons/fi';
import { resolveMenuHref } from '../../../services/menuService';
import { resolveMediaUrl, isCloudinaryUrl, resolveAdminHref } from '../../../services/storefrontApi';

const STRUCTURAL_ROUTES = [
  { _id: 'nav-home', name: 'Home', href: '/' },
  { _id: 'nav-shop', name: 'Shop', href: '/shop' },
  { _id: 'nav-about', name: 'About Us', href: '/about' },
  { _id: 'nav-gallery', name: 'Gallery', href: '/gallery' },
  { _id: 'nav-news', name: 'Journal', href: '/news' },
  { _id: 'nav-contact', name: 'Contact', href: '/contact' },
];

export default function Navbar({ settings, menuTree = [], loading = false }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const siteName = settings?.siteName || '';
  const logoUrl = resolveMediaUrl(settings?.logoUrl || '');
  const hasCmsMenu = Array.isArray(menuTree) && menuTree.length > 0;

  const isActive = (href) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E8DDC9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 text-[#252525] hover:text-[#C6A15B] cursor-pointer"
        >
          <FiMenu className="w-5 h-5" />
        </button>

        {/* Brand Identity (from WebsiteSettings) */}
        <Link href="/" className="flex items-center gap-3 no-underline group">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={siteName || 'Brand Logo'}
              width={140}
              height={40}
              unoptimized={!isCloudinaryUrl(logoUrl)}
              className="h-10 w-auto max-w-[140px] object-contain"
            />
          ) : (
            <span className="w-9 h-9 rounded-full border border-[#C6A15B] flex items-center justify-center text-[#C6A15B] font-luxury-serif text-lg">
              ✦
            </span>
          )}
          {siteName && (
            <div className="flex flex-col">
              <span className="font-luxury-serif text-xl sm:text-2xl font-semibold tracking-[0.12em] uppercase text-[#252525] group-hover:text-[#A6823F] transition-colors">
                {siteName}
              </span>
            </div>
          )}
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {loading ? (
            <div className="flex items-center gap-6">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-3 w-16 bg-[#E8DDC9]/70 animate-pulse" />
              ))}
            </div>
          ) : hasCmsMenu ? (
            menuTree.map((item) => {
              const href = resolveMenuHref(item);
              const children = item.children || [];
              const external = /^https?:\/\//i.test(href);
              return (
                <div key={item._id} className="relative group py-2">
                  {external ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] font-medium text-[#252525] hover:text-[#C6A15B] transition-colors no-underline"
                    >
                      <span>{item.name}</span>
                      {children.length > 0 && <FiChevronDown className="w-3.5 h-3.5" />}
                    </a>
                  ) : (
                    <Link
                      href={href}
                      className={`inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] font-medium transition-colors no-underline ${
                        isActive(href)
                          ? 'text-[#A6823F] border-b border-[#C6A15B] pb-0.5'
                          : 'text-[#252525] hover:text-[#C6A15B]'
                      }`}
                    >
                      <span>{item.name}</span>
                      {children.length > 0 && <FiChevronDown className="w-3.5 h-3.5" />}
                    </Link>
                  )}

                  {children.length > 0 && (
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-200 absolute left-0 top-full pt-2 z-50 min-w-[220px]">
                      <div className="bg-white border border-[#E8DDC9] shadow-xl py-2">
                        {children.map((child) => {
                          const childHref = resolveMenuHref(child);
                          const grandChildren = child.children || [];
                          return (
                            <div key={child._id} className="px-4 py-2 hover:bg-[#FAF7F0]">
                              <Link
                                href={childHref}
                                className="block text-xs uppercase tracking-[0.16em] font-medium text-[#252525] hover:text-[#A6823F] no-underline"
                              >
                                {child.name}
                              </Link>
                              {grandChildren.length > 0 && (
                                <div className="mt-1.5 pl-3 border-l border-[#E8DDC9] space-y-1">
                                  {grandChildren.map((gc) => (
                                    <Link
                                      key={gc._id}
                                      href={resolveMenuHref(gc)}
                                      className="block text-[11px] text-[#5C554B] hover:text-[#A6823F] no-underline py-0.5"
                                    >
                                      {gc.name}
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            STRUCTURAL_ROUTES.map((item) => (
              <Link
                key={item._id}
                href={item.href}
                className={`text-xs uppercase tracking-[0.2em] font-medium transition-colors no-underline ${
                  isActive(item.href)
                    ? 'text-[#A6823F] border-b border-[#C6A15B] pb-0.5'
                    : 'text-[#252525] hover:text-[#C6A15B]'
                }`}
              >
                {item.name}
              </Link>
            ))
          )}
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/shop"
            aria-label="Boutique catalog"
            className="p-2 text-[#252525] hover:text-[#C6A15B] transition-colors no-underline"
            title="Shop"
          >
            <FiShoppingBag className="w-[18px] h-[18px]" />
          </Link>
          <a
            href={resolveAdminHref('/Dashboard')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E8DDC9] hover:border-[#C6A15B] text-[11px] uppercase tracking-[0.18em] font-semibold text-[#252525] hover:text-[#A6823F] transition-colors no-underline"
            title="Open CMS Admin Panel"
          >
            <FiUser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CMS Admin</span>
          </a>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-[#FAF7F0] h-full shadow-2xl border-r border-[#E8DDC9] p-6 flex flex-col justify-between overflow-y-auto z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E8DDC9]">
                <span className="font-luxury-serif text-xl font-semibold tracking-widest uppercase text-[#252525]">
                  {siteName || 'Menu'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 text-[#252525] cursor-pointer"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {(hasCmsMenu ? menuTree : STRUCTURAL_ROUTES).map((item) => {
                  const href = item.href || resolveMenuHref(item);
                  return (
                    <div key={item._id} className="space-y-1.5">
                      <Link
                        href={href}
                        onClick={() => setMobileOpen(false)}
                        className="block py-1.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#252525] hover:text-[#A6823F] no-underline"
                      >
                        {item.name}
                      </Link>
                      {item.children?.length > 0 && (
                        <div className="pl-3 border-l border-[#C6A15B]/40 space-y-1">
                          {item.children.map((child) => (
                            <Link
                              key={child._id}
                              href={resolveMenuHref(child)}
                              onClick={() => setMobileOpen(false)}
                              className="block py-1 text-xs text-[#5C554B] hover:text-[#A6823F] no-underline"
                            >
                              {child.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-6 border-t border-[#E8DDC9]">
              <a
                href={resolveAdminHref('/Dashboard')}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center py-2.5 bg-[#252525] text-white text-xs uppercase tracking-[0.2em] font-semibold no-underline"
              >
                Open CMS Admin
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

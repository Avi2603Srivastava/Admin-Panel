'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FiInstagram,
  FiFacebook,
  FiTwitter,
  FiLinkedin,
  FiYoutube,
  FiMail,
  FiPhone,
  FiMapPin,
  FiArrowRight,
  FiCheckCircle,
} from 'react-icons/fi';
import { resolveMenuHref } from '../../../services/menuService';
import { subscribeNewsletter } from '../../../services/contactService';
import { resolveAdminHref } from '../../../services/storefrontApi';

export default function Footer({ settings, menuTree = [] }) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const social = settings?.socialLinks || {};
  const socialItems = [
    { key: 'instagram', href: social.instagram, icon: FiInstagram, label: 'Instagram' },
    { key: 'facebook', href: social.facebook, icon: FiFacebook, label: 'Facebook' },
    { key: 'twitter', href: social.twitter, icon: FiTwitter, label: 'Twitter' },
    { key: 'linkedin', href: social.linkedin, icon: FiLinkedin, label: 'LinkedIn' },
    { key: 'youtube', href: social.youtube, icon: FiYoutube, label: 'YouTube' },
  ].filter((s) => s.href && s.href.trim());

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await subscribeNewsletter(email);
      setStatusMsg('Thank you for joining our private circle.');
      setEmail('');
    } catch (err) {
      setErrorMsg(err.message || 'Subscription failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const navLinks =
    menuTree.length > 0
      ? menuTree.map((m) => ({ id: m._id, name: m.name, href: resolveMenuHref(m) }))
      : [
          { id: 'f-shop', name: 'Shop', href: '/shop' },
          { id: 'f-about', name: 'About Us', href: '/about' },
          { id: 'f-gallery', name: 'Gallery', href: '/gallery' },
          { id: 'f-news', name: 'Journal', href: '/news' },
          { id: 'f-contact', name: 'Contact', href: '/contact' },
        ];

  return (
    <footer className="bg-[#252525] text-[#FAF7F0] border-t border-[#C6A15B]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="lg:col-span-4 space-y-4">
          <p className="font-luxury-serif text-2xl sm:text-3xl font-semibold tracking-[0.12em] uppercase text-[#C6A15B] m-0">
            {settings?.siteName || 'CMS Jewellery'}
          </p>
          {settings?.footerText && (
            <p className="text-sm text-[#D6CFC2] leading-relaxed m-0">
              {settings.footerText}
            </p>
          )}
          {socialItems.length > 0 && (
            <div className="flex items-center gap-3 pt-2">
              {socialItems.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="w-9 h-9 rounded-full border border-[#C6A15B]/40 flex items-center justify-center text-[#FAF7F0] hover:bg-[#C6A15B] hover:text-[#252525] transition-colors no-underline"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Links (Dynamic from Menu CMS) */}
        <div className="lg:col-span-3 space-y-3">
          <h4 className="text-xs uppercase tracking-[0.22em] text-[#C6A15B] font-semibold">
            Navigation
          </h4>
          <ul className="space-y-2.5 list-none p-0 m-0">
            {navLinks.map((link) => (
              <li key={link.id}>
                <Link
                  href={link.href}
                  className="text-sm text-[#E8DDC9] hover:text-[#C6A15B] transition-colors no-underline"
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact Details (Dynamic from WebsiteSettings) */}
        <div className="lg:col-span-2 space-y-3">
          <h4 className="text-xs uppercase tracking-[0.22em] text-[#C6A15B] font-semibold">
            Boutique
          </h4>
          <div className="space-y-2.5 text-sm text-[#D6CFC2]">
            {settings?.contactEmail && (
              <p className="flex items-start gap-2 m-0 break-all">
                <FiMail className="w-4 h-4 text-[#C6A15B] mt-0.5 flex-shrink-0" />
                <span>{settings.contactEmail}</span>
              </p>
            )}
            {settings?.phone && (
              <p className="flex items-start gap-2 m-0">
                <FiPhone className="w-4 h-4 text-[#C6A15B] mt-0.5 flex-shrink-0" />
                <span>{settings.phone}</span>
              </p>
            )}
            {settings?.address && (
              <p className="flex items-start gap-2 m-0">
                <FiMapPin className="w-4 h-4 text-[#C6A15B] mt-0.5 flex-shrink-0" />
                <span>{settings.address}</span>
              </p>
            )}
            {!settings?.contactEmail && !settings?.phone && !settings?.address && (
              <p className="text-xs text-[#A69C8B] m-0">
                Configure boutique contact details in Website Settings.
              </p>
            )}
          </div>
        </div>

        {/* Newsletter (Dynamic via POST /api/contacts) */}
        <div className="lg:col-span-3 space-y-3">
          <h4 className="text-xs uppercase tracking-[0.22em] text-[#C6A15B] font-semibold">
            Private Circle
          </h4>
          <p className="text-xs text-[#D6CFC2] leading-relaxed m-0">
            Receive invitations to private viewings and seasonal releases.
          </p>
          <form onSubmit={handleNewsletter} className="space-y-2.5">
            <div className="flex border border-[#C6A15B]/50 bg-[#1D1D1D]">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Email address for newsletter"
                className="flex-1 bg-transparent px-3.5 py-2.5 text-xs text-white placeholder:text-[#8E8678] outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                aria-label="Subscribe"
                className="px-4 bg-[#C6A15B] hover:bg-[#A6823F] text-[#252525] font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <FiArrowRight className="w-4 h-4" />
              </button>
            </div>
            {statusMsg && (
              <p className="flex items-center gap-1.5 text-xs text-[#C6A15B] m-0">
                <FiCheckCircle className="w-3.5 h-3.5" />
                <span>{statusMsg}</span>
              </p>
            )}
            {errorMsg && <p className="text-xs text-rose-400 m-0">{errorMsg}</p>}
          </form>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A69C8B]">
          <span>
            {settings?.copyrightText ||
              `© ${new Date().getFullYear()} ${settings?.siteName || 'CMS Pro Jewellery'}`}
          </span>
          <div className="flex items-center gap-5">
            <Link href="/about" className="text-inherit hover:text-[#C6A15B] no-underline">
              Heritage
            </Link>
            <Link href="/contact" className="text-inherit hover:text-[#C6A15B] no-underline">
              Concierge
            </Link>
            <a
              href={resolveAdminHref('/login')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-inherit hover:text-[#C6A15B] no-underline"
            >
              Admin Login
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

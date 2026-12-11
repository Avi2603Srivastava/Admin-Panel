'use client';

import { useEffect, useState } from 'react';
import { FiX } from 'react-icons/fi';
import { getCmsActivePopups } from '../../../services/popupService';
import { sanitizeCmsHtml } from '../../../services/storefrontApi';
import LuxuryImage from './LuxuryImage';

export default function PromoPopup() {
  const [popup, setPopup] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    getCmsActivePopups()
      .then(({ items }) => {
        if (!active || !items.length) return;
        const first = items[0];
        const storageKey = `lux_popup_dismissed_${first._id}`;
        if (first.showOnce && typeof window !== 'undefined' && window.localStorage.getItem(storageKey)) {
          return;
        }
        setPopup(first);
        setVisible(true);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  if (!visible || !popup) return null;

  const handleClose = () => {
    if (popup.showOnce && typeof window !== 'undefined') {
      window.localStorage.setItem(`lux_popup_dismissed_${popup._id}`, '1');
    }
    setVisible(false);
  };

  const positionClass =
    popup.position === 'top'
      ? 'items-start pt-12'
      : popup.position === 'bottom'
      ? 'items-end pb-10'
      : 'items-center';

  const targetHref = popup.linkUrl || popup.webUrl || '';
  const bodyHtml = sanitizeCmsHtml(popup.content || popup.description || '');

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-center p-4 ${positionClass}`}
      role="dialog"
      aria-modal="true"
      aria-label={popup.title || popup.name || 'Announcement'}
    >
      <div className="relative w-full max-w-lg bg-white border border-[#C6A15B]/50 shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close announcement"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 border border-[#E8DDC9] text-[#252525] flex items-center justify-center hover:bg-[#252525] hover:text-white transition-colors cursor-pointer"
        >
          <FiX className="w-4 h-4" />
        </button>

        {popup.imageUrl && (
          <LuxuryImage
            src={popup.imageUrl}
            alt={popup.title || popup.name || 'Promotional banner'}
            containerClassName="w-full h-56"
          />
        )}

        <div className="p-6 sm:p-8 text-center bg-[#FAF7F0]">
          <p className="text-[11px] uppercase tracking-[0.25em] text-[#A6823F] font-semibold mb-2">
            Maison Announcement
          </p>
          <h3 className="font-luxury-serif text-2xl sm:text-3xl font-semibold text-[#252525] mb-3">
            {popup.title || popup.name}
          </h3>
          {bodyHtml && (
            <div
              className="luxury-prose text-sm text-[#4A4A4A] mb-5"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}
          {targetHref && (
            <a
              href={targetHref}
              target={/^https?:\/\//i.test(targetHref) ? '_blank' : undefined}
              rel={/^https?:\/\//i.test(targetHref) ? 'noopener noreferrer' : undefined}
              className="inline-block px-7 py-2.5 bg-[#252525] text-white hover:bg-[#C6A15B] text-xs uppercase tracking-[0.2em] font-semibold transition-colors no-underline"
            >
              Explore Now
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

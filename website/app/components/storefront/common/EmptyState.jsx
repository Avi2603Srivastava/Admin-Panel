'use client';

import Link from 'next/link';
import { FiLock } from 'react-icons/fi';
import { resolveAdminHref } from '../../../services/storefrontApi';

export default function EmptyState({
  title,
  description,
  requiresAuth = false,
  ctaHref,
  ctaLabel,
  icon: Icon,
}) {
  const isAdminRoute =
    typeof ctaHref === 'string' &&
    (ctaHref.startsWith('/Dashboard') || ctaHref.startsWith('/login'));
  const resolvedHref = isAdminRoute ? resolveAdminHref(ctaHref) : ctaHref;
  const isExternal = isAdminRoute || /^https?:\/\//i.test(String(resolvedHref || ''));

  return (
    <div className="rounded-sm border border-[#E8DDC9] bg-[#FAF7F0]/70 px-6 py-12 text-center max-w-2xl mx-auto">
      <div className="w-12 h-12 mx-auto mb-4 rounded-full border border-[#C6A15B]/40 bg-white flex items-center justify-center text-[#C6A15B]">
        {requiresAuth ? (
          <FiLock className="w-5 h-5" />
        ) : Icon ? (
          <Icon className="w-5 h-5" />
        ) : (
          <span className="font-luxury-serif text-xl">✦</span>
        )}
      </div>

      <h3 className="font-luxury-serif text-2xl font-semibold text-[#252525] tracking-wide mb-2">
        {title}
      </h3>
      <p className="text-sm text-[#5C554B] leading-relaxed max-w-lg mx-auto mb-0">
        {description}
      </p>

      {resolvedHref && ctaLabel && (
        <div className="mt-6">
          {isExternal ? (
            <a
              href={resolvedHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-2.5 border border-[#C6A15B] text-[#252525] hover:bg-[#C6A15B] hover:text-white text-xs uppercase tracking-[0.2em] font-semibold transition-colors duration-300 no-underline"
            >
              {ctaLabel}
            </a>
          ) : (
            <Link
              href={resolvedHref}
              className="inline-flex items-center gap-2 px-6 py-2.5 border border-[#C6A15B] text-[#252525] hover:bg-[#C6A15B] hover:text-white text-xs uppercase tracking-[0.2em] font-semibold transition-colors duration-300 no-underline"
            >
              {ctaLabel}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

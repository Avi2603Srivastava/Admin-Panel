'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { FiArrowLeft } from 'react-icons/fi';
import StorefrontShell from '../../components/storefront/layout/StorefrontShell';
import { getCmsNewsById } from '../../services/newsService';
import { sanitizeCmsHtml } from '../../services/storefrontApi';
import LuxuryImage from '../../components/storefront/common/LuxuryImage';
import EmptyState from '../../components/storefront/common/EmptyState';
import { SectionSkeleton } from '../../components/storefront/common/LoadingSkeleton';

export default function NewsDetailPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [state, setState] = useState({ item: null, requiresAuth: false, loading: true });

  useEffect(() => {
    let active = true;
    getCmsNewsById(id)
      .then((res) => {
        if (active) setState({ ...res, loading: false });
      })
      .catch(() => {
        if (active) setState({ item: null, requiresAuth: false, loading: false });
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <StorefrontShell>
      <div className="bg-white py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <Link
            href="/news"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-[#5C554B] hover:text-[#C6A15B] no-underline"
          >
            <FiArrowLeft className="w-4 h-4" />
            <span>Back to Journal</span>
          </Link>

          {state.loading ? (
            <SectionSkeleton cards={1} />
          ) : state.requiresAuth ? (
            <EmptyState
              requiresAuth
              title="Article Details Require Authorization"
              description="GET /api/news/:id is currently protected in the backend. Sign in as an admin to view this article."
              ctaHref="/login"
              ctaLabel="Admin Sign In"
            />
          ) : !state.item ? (
            <EmptyState
              title="Article Not Found"
              description="The requested article could not be found in the CMS News module."
              ctaHref="/news"
              ctaLabel="Browse Journal"
            />
          ) : (
            <article className="space-y-8">
              <header className="space-y-3 border-b border-[#E8DDC9] pb-6">
                <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.24em] text-[#A6823F] font-semibold">
                  <span>{state.item.category || 'Journal'}</span>
                  {state.item.publishedAt && (
                    <span>• {new Date(state.item.publishedAt).toLocaleDateString()}</span>
                  )}
                </div>
                <h1 className="font-luxury-serif text-4xl sm:text-5xl font-semibold text-[#252525] m-0">
                  {state.item.title}
                </h1>
                {state.item.excerpt && (
                  <p className="text-sm sm:text-base text-[#5C554B] m-0">
                    {state.item.excerpt}
                  </p>
                )}
              </header>

              {(state.item.imageUrl || state.item.ogImage) && (
                <LuxuryImage
                  src={state.item.imageUrl || state.item.ogImage}
                  alt={state.item.title}
                  containerClassName="w-full h-72 sm:h-[440px] border border-[#E8DDC9]"
                />
              )}

              <div
                className="luxury-prose text-base leading-relaxed"
                dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(state.item.content || '') }}
              />
            </article>
          )}
        </div>
      </div>
    </StorefrontShell>
  );
}

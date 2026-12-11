'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { FiArrowLeft } from 'react-icons/fi';
import StorefrontShell from '../../components/storefront/layout/StorefrontShell';
import { getPageBySlugOrKeywords } from '../../services/pageService';
import { sanitizeCmsHtml } from '../../services/storefrontApi';
import LuxuryImage from '../../components/storefront/common/LuxuryImage';
import EmptyState from '../../components/storefront/common/EmptyState';
import ErrorState from '../../components/storefront/common/ErrorState';
import { SectionSkeleton } from '../../components/storefront/common/LoadingSkeleton';

export default function DynamicCmsPage() {
  const params = useParams();
  const slug = decodeURIComponent(String(params?.slug || ''));

  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { page: found } = await getPageBySlugOrKeywords([slug]);
      setPage(found);
    } catch (err) {
      setError(err.message || 'Failed to load page');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    getPageBySlugOrKeywords([slug])
      .then(({ page: found }) => {
        if (active) {
          setPage(found);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load page');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <StorefrontShell>
      <div className="bg-white py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-[#5C554B] hover:text-[#C6A15B] no-underline"
          >
            <FiArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          {loading ? (
            <SectionSkeleton cards={1} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : !page ? (
            <EmptyState
              title="CMS Page Not Found"
              description={`No published active page matched "/${slug}". Create or publish it inside the CMS Pages module.`}
              ctaHref="/Dashboard/pages"
              ctaLabel="Manage Pages in CMS"
            />
          ) : (
            <article className="space-y-8">
              <header className="space-y-3 border-b border-[#E8DDC9] pb-6">
                <p className="text-[11px] uppercase tracking-[0.26em] text-[#A6823F] font-semibold m-0">
                  /{page.customUrl}
                </p>
                <h1 className="font-luxury-serif text-4xl sm:text-5xl font-semibold text-[#252525] m-0">
                  {page.pageHeading || page.pageTitle}
                </h1>
                {page.metaDescriptions && (
                  <p className="text-sm sm:text-base text-[#5C554B] m-0">
                    {page.metaDescriptions}
                  </p>
                )}
              </header>

              {(page.featuredImage || page.ogImage) && (
                <LuxuryImage
                  src={page.featuredImage || page.ogImage}
                  alt={page.pageHeading || page.pageTitle}
                  containerClassName="w-full h-72 sm:h-[420px] border border-[#E8DDC9]"
                />
              )}

              {page.pageBody ? (
                <div
                  className="luxury-prose text-base leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(page.pageBody) }}
                />
              ) : (
                <EmptyState
                  title="No Body Content Added"
                  description="Edit this page in the CMS Dashboard to add editorial copy."
                  ctaHref={`/Dashboard/pages/${page._id}`}
                  ctaLabel="Edit Page in CMS"
                />
              )}
            </article>
          )}
        </div>
      </div>
    </StorefrontShell>
  );
}

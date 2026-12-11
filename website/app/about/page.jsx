'use client';

import { useEffect, useState, useCallback } from 'react';
import StorefrontShell from '../components/storefront/layout/StorefrontShell';
import { getPageBySlugOrKeywords } from '../services/pageService';
import { getPublicWebsiteSettings } from '../services/settingsService';
import { getCmsImageGallery } from '../services/galleryService';
import { sanitizeCmsHtml } from '../services/storefrontApi';
import LuxuryImage from '../components/storefront/common/LuxuryImage';
import EmptyState from '../components/storefront/common/EmptyState';
import ErrorState from '../components/storefront/common/ErrorState';
import { SectionSkeleton } from '../components/storefront/common/LoadingSkeleton';

export default function AboutPage() {
  const [aboutPage, setAboutPage] = useState(null);
  const [extraPages, setExtraPages] = useState([]);
  const [settings, setSettings] = useState(null);
  const [galleryState, setGalleryState] = useState({ items: [], requiresAuth: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [{ page, allPages }, publicSettings, gallery] = await Promise.all([
        getPageBySlugOrKeywords(['about', 'about-us', 'our-story', 'brand-story', 'heritage']),
        getPublicWebsiteSettings().catch(() => ({})),
        getCmsImageGallery(6).catch(() => ({ items: [], requiresAuth: false })),
      ]);
      setAboutPage(page);
      setExtraPages(allPages.filter((p) => !page || p._id !== page._id).slice(0, 3));
      setSettings(publicSettings);
      setGalleryState(gallery);
    } catch (err) {
      setError(err.message || 'Failed to load About Us content');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      getPageBySlugOrKeywords(['about', 'about-us', 'our-story', 'brand-story', 'heritage']),
      getPublicWebsiteSettings().catch(() => ({})),
      getCmsImageGallery(6).catch(() => ({ items: [], requiresAuth: false })),
    ])
      .then(([{ page, allPages }, publicSettings, gallery]) => {
        if (!active) return;
        setAboutPage(page);
        setExtraPages(allPages.filter((p) => !page || p._id !== page._id).slice(0, 3));
        setSettings(publicSettings);
        setGalleryState(gallery);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load About Us content');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <StorefrontShell>
      {/* Header */}
      <section className="bg-[#FAF7F0] border-b border-[#E8DDC9] py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center space-y-3">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#A6823F] font-semibold m-0">
            Maison Heritage &amp; Craftsmanship
          </p>
          <h1 className="font-luxury-serif text-4xl sm:text-5xl font-semibold text-[#252525] m-0">
            {aboutPage?.pageHeading || aboutPage?.pageTitle || `About ${settings?.siteName || 'Our Maison'}`}
          </h1>
          {(aboutPage?.metaDescriptions || settings?.tagline) && (
            <p className="text-sm sm:text-base text-[#5C554B] max-w-2xl mx-auto m-0">
              {aboutPage?.metaDescriptions || settings?.tagline}
            </p>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-16">
        {loading ? (
          <SectionSkeleton cards={2} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !aboutPage ? (
          <EmptyState
            title="About Us Page Not Yet Published in CMS"
            description="Create and publish a page with custom URL 'about' or 'about-us' in the CMS Pages module to display your brand story, craftsmanship, and philosophy here."
            ctaHref="/Dashboard/pages/add"
            ctaLabel="Create About Page in CMS"
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {(aboutPage.featuredImage || aboutPage.ogImage) && (
              <div className="lg:col-span-5">
                <LuxuryImage
                  src={aboutPage.featuredImage || aboutPage.ogImage}
                  alt={aboutPage.pageHeading || aboutPage.pageTitle}
                  containerClassName="w-full h-[380px] sm:h-[460px] border border-[#E8DDC9]"
                />
              </div>
            )}
            <div className={aboutPage.featuredImage || aboutPage.ogImage ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#A6823F] font-semibold mb-2">
                Our Story &amp; Philosophy
              </p>
              <h2 className="font-luxury-serif text-3xl sm:text-4xl font-semibold text-[#252525] mb-5">
                {aboutPage.pageTitle || aboutPage.pageHeading}
              </h2>
              {aboutPage.pageBody ? (
                <div
                  className="luxury-prose text-base leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(aboutPage.pageBody) }}
                />
              ) : (
                <p className="text-sm text-[#5C554B]">
                  No body content has been added to this CMS page yet.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Additional Editorial Highlights from CMS Pages */}
        {extraPages.length > 0 && (
          <div className="space-y-6 pt-8 border-t border-[#E8DDC9]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#A6823F] font-semibold m-0">
                Craftsmanship &amp; Pillars
              </p>
              <h2 className="font-luxury-serif text-3xl font-semibold text-[#252525] m-0 mt-1">
                Maison Highlights
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {extraPages.map((pg) => (
                <div key={pg._id} className="border border-[#E8DDC9] bg-[#FAF7F0]/50 p-6 space-y-2.5">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#A6823F] font-semibold m-0">
                    /{pg.customUrl}
                  </p>
                  <h3 className="font-luxury-serif text-2xl font-semibold text-[#252525] m-0">
                    {pg.pageHeading || pg.pageTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C554B] m-0 leading-relaxed">
                    {pg.metaDescriptions || 'Published CMS highlight page.'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Craftsmanship Gallery (when authorized) */}
        <div className="space-y-6 pt-8 border-t border-[#E8DDC9]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-[#A6823F] font-semibold m-0">
              Visual Heritage
            </p>
            <h2 className="font-luxury-serif text-3xl font-semibold text-[#252525] m-0 mt-1">
              Atelier Gallery
            </h2>
          </div>

          {galleryState.requiresAuth ? (
            <EmptyState
              requiresAuth
              title="Gallery Preview Requires Admin Session"
              description="GET /api/image-gallery is a protected admin endpoint. Sign in to preview atelier campaign images here."
              ctaHref="/login"
              ctaLabel="Admin Sign In"
            />
          ) : galleryState.items.length === 0 ? (
            <EmptyState
              title="No Atelier Images Published"
              description="Publish images in CMS Image Gallery to showcase craftsmanship photography here."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {galleryState.items.slice(0, 3).map((img) => (
                <div key={img._id} className="border border-[#E8DDC9] overflow-hidden">
                  <LuxuryImage
                    src={img.imageUrl}
                    alt={img.title}
                    containerClassName="w-full h-64"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}

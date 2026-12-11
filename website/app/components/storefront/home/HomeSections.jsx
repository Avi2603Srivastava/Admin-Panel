'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FiArrowRight,
  FiPlay,
  FiDownload,
  FiCheckCircle,
  FiShoppingBag,
  FiMessageSquare,
} from 'react-icons/fi';
import { getPublishedPages } from '../../../services/pageService';
import { getPublicSliders } from '../../../services/sliderService';
import { getCmsImageGallery, getCmsVideoGallery } from '../../../services/galleryService';
import { getCmsNewsArticles } from '../../../services/newsService';
import { getCmsDownloadableCatalogues } from '../../../services/mediaService';
import { subscribeNewsletter } from '../../../services/contactService';
import { stripHtml, resolveMediaUrl } from '../../../services/storefrontApi';
import LuxuryImage from '../common/LuxuryImage';
import EmptyState from '../common/EmptyState';
import ErrorState from '../common/ErrorState';
import { SectionSkeleton } from '../common/LoadingSkeleton';

function SectionHeader({ eyebrow, title, subtitle, actionHref, actionLabel }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
      <div className="space-y-2 max-w-2xl">
        {eyebrow && (
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#A6823F] font-semibold m-0">
            {eyebrow}
          </p>
        )}
        <h2 className="font-luxury-serif text-3xl sm:text-4xl font-semibold text-[#252525] tracking-wide m-0">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-[#5C554B] leading-relaxed m-0">{subtitle}</p>
        )}
      </div>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-[#252525] hover:text-[#C6A15B] border-b border-[#C6A15B] pb-1 transition-colors no-underline"
        >
          <span>{actionLabel}</span>
          <FiArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

export default function HomeSections() {
  const [pages, setPages] = useState([]);
  const [pagesLoading, setPagesLoading] = useState(true);
  const [pagesError, setPagesError] = useState('');

  const [promoSlider, setPromoSlider] = useState(null);

  const [imagesState, setImagesState] = useState({ items: [], requiresAuth: false, loading: true });
  const [videosState, setVideosState] = useState({ items: [], requiresAuth: false, loading: true });
  const [newsState, setNewsState] = useState({ items: [], requiresAuth: false, loading: true });
  const [cataloguesState, setCataloguesState] = useState({ items: [], requiresAuth: false, loading: true });

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaving, setNewsletterSaving] = useState(false);
  const [newsletterSuccess, setNewsletterSuccess] = useState('');
  const [newsletterError, setNewsletterError] = useState('');

  useEffect(() => {
    let active = true;

    getPublishedPages({ limit: 50 })
      .then((data) => {
        if (active) {
          setPages(data);
          setPagesError('');
        }
      })
      .catch((err) => {
        if (active) setPagesError(err.message || 'Failed to load CMS pages');
      })
      .finally(() => {
        if (active) setPagesLoading(false);
      });

    getPublicSliders()
      .then((sliders) => {
        if (active && sliders.length > 1) {
          setPromoSlider(sliders[1]);
        }
      })
      .catch(() => {});

    getCmsImageGallery(6)
      .then((res) => {
        if (active) setImagesState({ ...res, loading: false });
      })
      .catch(() => {
        if (active) setImagesState({ items: [], requiresAuth: false, loading: false });
      });

    getCmsVideoGallery(3)
      .then((res) => {
        if (active) setVideosState({ ...res, loading: false });
      })
      .catch(() => {
        if (active) setVideosState({ items: [], requiresAuth: false, loading: false });
      });

    getCmsNewsArticles(3)
      .then((res) => {
        if (active) setNewsState({ ...res, loading: false });
      })
      .catch(() => {
        if (active) setNewsState({ items: [], requiresAuth: false, loading: false });
      });

    getCmsDownloadableCatalogues(4)
      .then((res) => {
        if (active) setCataloguesState({ ...res, loading: false });
      })
      .catch(() => {
        if (active) setCataloguesState({ items: [], requiresAuth: false, loading: false });
      });

    return () => {
      active = false;
    };
  }, []);

  const brandStoryPage =
    pages.find((p) => {
      const key = `${p.customUrl || ''} ${p.pageHeading || ''} ${p.pageTitle || ''}`.toLowerCase();
      return key.includes('about') || key.includes('story') || key.includes('heritage');
    }) || pages[0] || null;

  const featuredPages = pages.slice(0, 3);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSaving(true);
    setNewsletterSuccess('');
    setNewsletterError('');
    try {
      await subscribeNewsletter(newsletterEmail);
      setNewsletterSuccess('Welcome to the private circle. Your email has been recorded.');
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterError(err.message || 'Unable to subscribe right now.');
    } finally {
      setNewsletterSaving(false);
    }
  };

  return (
    <>
      {/* 1. Featured Collections (from CMS Pages) */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <SectionHeader
            eyebrow="Curated Editions"
            title="Featured Collections & Pages"
            subtitle="Explore editorial pages and signature collections published directly from the CMS."
            actionHref="/shop"
            actionLabel="Explore Boutique"
          />

          {pagesLoading ? (
            <SectionSkeleton cards={3} />
          ) : pagesError ? (
            <ErrorState message={pagesError} />
          ) : featuredPages.length === 0 ? (
            <EmptyState
              title="No Published Collections or Pages Yet"
              description="Publish pages in the CMS Pages module to showcase your featured jewellery collections here."
              ctaHref="/Dashboard/pages"
              ctaLabel="Add Pages in CMS"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {featuredPages.map((pg) => (
                <Link
                  key={pg._id}
                  href={`/pages/${encodeURIComponent((pg.customUrl || pg._id).replace(/^\/+/, ''))}`}
                  className="group block border border-[#E8DDC9] bg-[#FAF7F0]/50 hover:border-[#C6A15B] transition-all duration-300 no-underline overflow-hidden"
                >
                  <LuxuryImage
                    src={pg.featuredImage || pg.ogImage}
                    alt={pg.pageHeading || pg.pageTitle}
                    containerClassName="w-full h-64"
                    className="group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="p-6 space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.24em] text-[#A6823F] font-semibold m-0">
                      /{pg.customUrl}
                    </p>
                    <h3 className="font-luxury-serif text-2xl font-semibold text-[#252525] group-hover:text-[#A6823F] transition-colors m-0">
                      {pg.pageHeading || pg.pageTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C554B] line-clamp-2 leading-relaxed m-0">
                      {pg.metaDescriptions || stripHtml(pg.pageBody) || 'View full editorial details.'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Shop by Category / Best Sellers / New Arrivals (Product Catalog Status) */}
      <section className="py-16 sm:py-20 bg-[#FAF7F0] border-y border-[#E8DDC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <SectionHeader
            eyebrow="Fine Jewellery Boutique"
            title="Shop by Category, Best Sellers & New Arrivals"
            subtitle="Product catalog sections await dedicated Product, Category, and Variant backend APIs."
            actionHref="/shop"
            actionLabel="Open Boutique View"
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              {
                tag: 'Shop by Category',
                title: 'Jewellery Categories',
                desc: 'Dynamic category filtering requires a Product Category model and public GET /api/categories endpoint.',
              },
              {
                tag: 'Best-Selling Jewellery',
                title: 'Signature Bestsellers',
                desc: 'Bestseller ranking requires Product and Order analytics models (see JEWELLERY_MISSING_MODULES.md).',
              },
              {
                tag: 'New Arrivals',
                title: 'Latest Creations',
                desc: 'Live jewellery SKUs, pricing, weights, and purity variants require a Product Management API.',
              },
            ].map((card) => (
              <div
                key={card.tag}
                className="bg-white border border-[#E8DDC9] p-7 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="w-10 h-10 rounded-full border border-[#C6A15B]/50 flex items-center justify-center text-[#C6A15B]">
                    <FiShoppingBag className="w-4 h-4" />
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-[#A6823F] font-semibold m-0">
                    {card.tag}
                  </p>
                  <h3 className="font-luxury-serif text-2xl font-semibold text-[#252525] m-0">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C554B] leading-relaxed m-0">
                    {card.desc}
                  </p>
                </div>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#252525] hover:text-[#C6A15B] no-underline"
                >
                  <span>View Shop Status</span>
                  <FiArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Promotional Banner (from secondary Slider or CMS Page) */}
      {promoSlider && (
        <section className="relative bg-[#252525] text-white overflow-hidden">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#C6A15B] font-semibold m-0">
                Atelier Spotlight
              </p>
              <h2 className="font-luxury-serif text-3xl sm:text-4xl font-semibold text-white m-0">
                {promoSlider.title || promoSlider.name}
              </h2>
              {promoSlider.description && (
                <p className="text-sm text-[#E8DDC9] leading-relaxed m-0">
                  {stripHtml(promoSlider.description)}
                </p>
              )}
              <div className="pt-2">
                <Link
                  href={promoSlider.link || '/shop'}
                  className="inline-flex items-center gap-2 px-6 py-2.5 border border-[#C6A15B] text-[#C6A15B] hover:bg-[#C6A15B] hover:text-[#252525] text-xs uppercase tracking-[0.2em] font-semibold transition-colors no-underline"
                >
                  <span>Explore Spotlight</span>
                  <FiArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 h-72 lg:h-96">
              <LuxuryImage
                src={promoSlider.image}
                alt={promoSlider.title || promoSlider.name || 'Promotional showcase'}
                containerClassName="w-full h-full"
              />
            </div>
          </div>
        </section>
      )}

      {/* 4. Brand Story (from CMS Pages) */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          {brandStoryPage ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <LuxuryImage
                  src={brandStoryPage.featuredImage || brandStoryPage.ogImage}
                  alt={brandStoryPage.pageHeading || brandStoryPage.pageTitle}
                  containerClassName="w-full h-[380px] sm:h-[440px] border border-[#E8DDC9]"
                />
              </div>
              <div className="lg:col-span-6 space-y-5">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#A6823F] font-semibold m-0">
                  Maison Heritage
                </p>
                <h2 className="font-luxury-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#252525] leading-tight m-0">
                  {brandStoryPage.pageHeading || brandStoryPage.pageTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#4A4A4A] leading-relaxed line-clamp-5 m-0">
                  {brandStoryPage.metaDescriptions ||
                    stripHtml(brandStoryPage.pageBody) ||
                    'Crafted with heritage artistry and certified gemstones.'}
                </p>
                <div className="pt-2">
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-2 px-7 py-3 bg-[#252525] hover:bg-[#C6A15B] text-white hover:text-[#252525] text-xs uppercase tracking-[0.2em] font-semibold transition-colors no-underline"
                  >
                    <span>Read Our Story</span>
                    <FiArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              title="Brand Story Page Pending"
              description="Create and publish an About Us or Brand Story page in the CMS Pages module to display your heritage narrative here."
              ctaHref="/Dashboard/pages/add"
              ctaLabel="Create Story Page"
            />
          )}
        </div>
      </section>

      {/* 5. Image Gallery (CMS Protected — Authorized Session Preview or Clean Notice) */}
      <section className="py-16 sm:py-20 bg-[#FAF7F0] border-t border-[#E8DDC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <SectionHeader
            eyebrow="Campaign Lookbook"
            title="Jewellery Image Gallery"
            subtitle="Campaign photography managed via the CMS Image Gallery module on Cloudinary."
            actionHref="/gallery"
            actionLabel="View Full Gallery"
          />

          {imagesState.loading ? (
            <SectionSkeleton cards={3} />
          ) : imagesState.requiresAuth ? (
            <EmptyState
              requiresAuth
              title="Image Gallery Requires Public Read Endpoint or Admin Session"
              description="GET /api/image-gallery is currently protected behind admin JWT authentication. Sign in to the CMS to preview live Cloudinary lookbook images here, or expose a public read route after backend review."
              ctaHref="/login"
              ctaLabel="Sign In to Preview"
            />
          ) : imagesState.items.length === 0 ? (
            <EmptyState
              title="No Gallery Images Published"
              description="Upload and publish images in the CMS Image Gallery module to display them here."
              ctaHref="/Dashboard/image-gallery"
              ctaLabel="Manage Image Gallery"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {imagesState.items.map((img) => (
                <div
                  key={img._id}
                  className="group border border-[#E8DDC9] bg-white overflow-hidden"
                >
                  <LuxuryImage
                    src={img.imageUrl}
                    alt={img.title}
                    containerClassName="w-full h-72"
                    className="group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="p-4 flex items-center justify-between gap-2">
                    <h3 className="font-luxury-serif text-lg font-semibold text-[#252525] truncate m-0">
                      {img.title}
                    </h3>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#A6823F] font-semibold">
                      {img.category || 'Campaign'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Video Gallery */}
      <section className="py-16 sm:py-20 bg-white border-t border-[#E8DDC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <SectionHeader
            eyebrow="Atelier Films"
            title="Video Gallery"
            subtitle="Craftsmanship films and campaign showcases from the CMS Video Gallery."
            actionHref="/gallery"
            actionLabel="Watch All Films"
          />

          {videosState.loading ? (
            <SectionSkeleton cards={3} />
          ) : videosState.requiresAuth ? (
            <EmptyState
              requiresAuth
              title="Video Gallery Requires Public Read Endpoint or Admin Session"
              description="GET /api/video-gallery is currently protected in the backend. Sign in as an admin to preview published videos."
              ctaHref="/login"
              ctaLabel="Sign In to Preview"
            />
          ) : videosState.items.length === 0 ? (
            <EmptyState
              title="No Promotional Videos Published"
              description="Add and publish videos in the CMS Video Gallery module to showcase them here."
              ctaHref="/Dashboard/video-gallery"
              ctaLabel="Manage Video Gallery"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {videosState.items.map((vid) => (
                <a
                  key={vid._id}
                  href={vid.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block border border-[#E8DDC9] bg-[#FAF7F0] overflow-hidden no-underline"
                >
                  <div className="relative h-56">
                    <LuxuryImage
                      src={vid.thumbnail}
                      alt={vid.title}
                      containerClassName="w-full h-full"
                    />
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center group-hover:bg-black/40 transition-colors">
                      <span className="w-12 h-12 rounded-full bg-[#C6A15B] text-[#252525] flex items-center justify-center shadow-lg">
                        <FiPlay className="w-5 h-5 ml-0.5" />
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#A6823F] font-semibold m-0 mb-1">
                      {vid.category || 'Film'}
                    </p>
                    <h3 className="font-luxury-serif text-xl font-semibold text-[#252525] truncate m-0">
                      {vid.title}
                    </h3>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. Customer Testimonials (Missing CMS Module Notice) */}
      <section className="py-16 sm:py-20 bg-[#FAF7F0] border-t border-[#E8DDC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <SectionHeader
            eyebrow="Client Reflections"
            title="Customer Testimonials"
            subtitle="Authentic client stories and verified reviews."
          />
          <EmptyState
            icon={FiMessageSquare}
            title="Testimonials & Reviews Module Not Yet Implemented"
            description="The current CMS backend does not yet include a Testimonials or Product Reviews API. Once added, verified patron stories will render dynamically here."
          />
        </div>
      </section>

      {/* 8. Latest News / Journal */}
      <section className="py-16 sm:py-20 bg-white border-t border-[#E8DDC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <SectionHeader
            eyebrow="Maison Journal"
            title="Latest News & Stories"
            subtitle="Editorial notes, trunk show announcements, and gemstone insights."
            actionHref="/news"
            actionLabel="Read Journal"
          />

          {newsState.loading ? (
            <SectionSkeleton cards={3} />
          ) : newsState.requiresAuth ? (
            <EmptyState
              requiresAuth
              title="News Feed Requires Public Read Endpoint or Admin Session"
              description="GET /api/news currently requires admin authentication. Sign in to preview published articles or expose a public read endpoint on /api/news."
              ctaHref="/login"
              ctaLabel="Sign In to Preview"
            />
          ) : newsState.items.length === 0 ? (
            <EmptyState
              title="No Journal Articles Published"
              description="Create and publish articles in the CMS News module to display them here."
              ctaHref="/Dashboard/news"
              ctaLabel="Manage News in CMS"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {newsState.items.map((article) => (
                <Link
                  key={article._id}
                  href={`/news/${article._id}`}
                  className="group block border border-[#E8DDC9] bg-[#FAF7F0]/40 hover:border-[#C6A15B] transition-colors no-underline overflow-hidden"
                >
                  <LuxuryImage
                    src={article.imageUrl || article.ogImage}
                    alt={article.title}
                    containerClassName="w-full h-56"
                  />
                  <div className="p-6 space-y-2">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#A6823F] font-semibold">
                      <span>{article.category || 'Journal'}</span>
                      <span>
                        {article.publishedAt
                          ? new Date(article.publishedAt).toLocaleDateString()
                          : ''}
                      </span>
                    </div>
                    <h3 className="font-luxury-serif text-2xl font-semibold text-[#252525] group-hover:text-[#A6823F] transition-colors m-0">
                      {article.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C554B] line-clamp-2 m-0">
                      {article.excerpt || stripHtml(article.content)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. Downloadable Catalogues (from Attachments / Media Library when authorized) */}
      {!cataloguesState.loading && cataloguesState.items.length > 0 && (
        <section className="py-14 bg-[#FAF7F0] border-t border-[#E8DDC9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <SectionHeader
              eyebrow="Digital Lookbooks"
              title="Downloadable Catalogues"
              subtitle="Official brochures and lookbooks hosted on Cloudinary via CMS Media Library."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {cataloguesState.items.map((doc) => (
                <a
                  key={doc._id}
                  href={resolveMediaUrl(doc.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-4 bg-white border border-[#E8DDC9] hover:border-[#C6A15B] text-[#252525] no-underline transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate m-0">{doc.title}</p>
                    <p className="text-[11px] text-[#7A6B52] uppercase tracking-wider m-0 mt-0.5">
                      {doc.format || doc.category || 'Document'}
                    </p>
                  </div>
                  <FiDownload className="w-4 h-4 text-[#C6A15B] flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. Newsletter Subscription (Connected to POST /api/contacts) */}
      <section className="py-16 sm:py-20 bg-[#FAF7F0] border-t border-[#E8DDC9]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#A6823F] font-semibold m-0">
            Private Invitations
          </p>
          <h2 className="font-luxury-serif text-3xl sm:text-4xl font-semibold text-[#252525] m-0">
            Join the Maison Journal
          </h2>
          <p className="text-sm text-[#5C554B] max-w-xl mx-auto leading-relaxed m-0">
            Receive curated dispatches on heritage craftsmanship, bespoke appointments, and upcoming collections.
          </p>

          <form
            onSubmit={handleNewsletterSubmit}
            className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-2"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Newsletter email address"
              className="flex-1 px-4 py-3 bg-white border border-[#E8DDC9] focus:border-[#C6A15B] text-sm text-[#252525] outline-none"
            />
            <button
              type="submit"
              disabled={newsletterSaving}
              className="px-7 py-3 bg-[#252525] hover:bg-[#C6A15B] text-white hover:text-[#252525] text-xs uppercase tracking-[0.22em] font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {newsletterSaving ? 'Joining...' : 'Subscribe'}
            </button>
          </form>

          {newsletterSuccess && (
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#2E6B47] font-medium m-0">
              <FiCheckCircle className="w-4 h-4" />
              <span>{newsletterSuccess}</span>
            </p>
          )}
          {newsletterError && (
            <p className="text-xs sm:text-sm text-[#9E4A3B] m-0">{newsletterError}</p>
          )}
        </div>
      </section>
    </>
  );
}

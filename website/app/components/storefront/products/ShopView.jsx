'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { FiSearch, FiSliders, FiShoppingBag, FiArrowRight } from 'react-icons/fi';
import { getPublishedPages } from '../../../services/pageService';
import { stripHtml, resolveAdminHref } from '../../../services/storefrontApi';
import LuxuryImage from '../common/LuxuryImage';
import EmptyState from '../common/EmptyState';
import { SectionSkeleton } from '../common/LoadingSkeleton';

export default function ShopView() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  const [collectionPages, setCollectionPages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublishedPages({ limit: 50 })
      .then((pages) => {
        if (active) setCollectionPages(pages);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return collectionPages.filter((p) => {
      if (!q) return true;
      return (
        (p.pageHeading || '').toLowerCase().includes(q) ||
        (p.pageTitle || '').toLowerCase().includes(q) ||
        (p.customUrl || '').toLowerCase().includes(q)
      );
    });
  }, [collectionPages, search]);

  return (
    <div className="bg-white">
      {/* Page Banner */}
      <section className="bg-[#FAF7F0] border-b border-[#E8DDC9] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center space-y-3">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#A6823F] font-semibold m-0">
            Fine Jewellery Boutique
          </p>
          <h1 className="font-luxury-serif text-4xl sm:text-5xl font-semibold text-[#252525] m-0">
            Collections &amp; Shop
          </h1>
          <p className="text-sm text-[#5C554B] max-w-2xl mx-auto m-0">
            Browse jewellery search &amp; filter controls and published CMS collection pages.
          </p>
        </div>
      </section>

      {/* Search, Category, Price & Sort Toolbar */}
      <section className="border-b border-[#E8DDC9] bg-white sticky top-20 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <FiSearch className="w-4 h-4 text-[#7A6B52] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search collections or jewellery..."
              aria-label="Search collections or jewellery"
              className="w-full pl-10 pr-4 py-2.5 border border-[#E8DDC9] focus:border-[#C6A15B] text-xs sm:text-sm outline-none bg-[#FAF7F0]/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#7A6B52] mr-1">
              <FiSliders className="w-3.5 h-3.5" />
              Filters:
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Category filter"
              className="px-3 py-2 border border-[#E8DDC9] text-xs bg-white text-[#252525] outline-none"
            >
              <option value="all">All Categories (API Pending)</option>
            </select>

            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              aria-label="Price filter"
              className="px-3 py-2 border border-[#E8DDC9] text-xs bg-white text-[#252525] outline-none"
            >
              <option value="all">All Prices (API Pending)</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="px-3 py-2 border border-[#E8DDC9] text-xs bg-white text-[#252525] outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </section>

      {/* Honest Missing Product API Notice (No Fake Products) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-14">
        <EmptyState
          icon={FiShoppingBag}
          title="Product Catalog APIs Are Not Yet Implemented"
          description="Per audit verification, the backend CMS does not currently provide Product, Product Category, Variant, Pricing, or Inventory models/endpoints. Rather than rendering dummy products, this storefront reports the gap transparently in JEWELLERY_MISSING_MODULES.md."
          ctaHref="/product"
          ctaLabel="View Product Page Architecture"
        />

        {/* Real Published CMS Pages Shown as Editorial Collections */}
        <div className="space-y-6 pt-6 border-t border-[#E8DDC9]">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#A6823F] font-semibold m-0">
                Live CMS Content
              </p>
              <h2 className="font-luxury-serif text-3xl font-semibold text-[#252525] m-0 mt-1">
                Published CMS Collection Pages
              </h2>
            </div>
            <a
              href={resolveAdminHref('/Dashboard/pages')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs uppercase tracking-[0.18em] font-semibold text-[#A6823F] hover:underline no-underline"
            >
              Manage in CMS →
            </a>
          </div>

          {loading ? (
            <SectionSkeleton cards={3} />
          ) : filteredPages.length === 0 ? (
            <EmptyState
              title="No Matching Published CMS Pages"
              description="No published pages match your search, or no pages have been published in CMS Pages yet."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredPages.map((pg) => (
                <Link
                  key={pg._id}
                  href={`/pages/${encodeURIComponent((pg.customUrl || pg._id).replace(/^\/+/, ''))}`}
                  className="group block border border-[#E8DDC9] bg-[#FAF7F0]/40 hover:border-[#C6A15B] transition-all no-underline overflow-hidden"
                >
                  <LuxuryImage
                    src={pg.featuredImage || pg.ogImage}
                    alt={pg.pageHeading || pg.pageTitle}
                    containerClassName="w-full h-64"
                    className="group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="p-6 space-y-2">
                    <h3 className="font-luxury-serif text-2xl font-semibold text-[#252525] group-hover:text-[#A6823F] m-0">
                      {pg.pageHeading || pg.pageTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C554B] line-clamp-2 m-0">
                      {pg.metaDescriptions || stripHtml(pg.pageBody) || 'Open page details.'}
                    </p>
                    <span className="inline-flex items-center gap-1.5 pt-2 text-[11px] uppercase tracking-[0.2em] font-semibold text-[#A6823F]">
                      <span>Explore</span>
                      <FiArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

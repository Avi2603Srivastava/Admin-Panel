'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import StorefrontShell from '../components/storefront/layout/StorefrontShell';
import { getCmsNewsArticles } from '../services/newsService';
import { stripHtml } from '../services/storefrontApi';
import LuxuryImage from '../components/storefront/common/LuxuryImage';
import EmptyState from '../components/storefront/common/EmptyState';
import { SectionSkeleton } from '../components/storefront/common/LoadingSkeleton';

export default function NewsListingPage() {
  const [state, setState] = useState({ items: [], requiresAuth: false, loading: true });
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    let active = true;
    getCmsNewsArticles(50)
      .then((res) => {
        if (active) setState({ ...res, loading: false });
      })
      .catch(() => {
        if (active) setState({ items: [], requiresAuth: false, loading: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(['all']);
    state.items.forEach((n) => {
      if (n.category) set.add(n.category);
    });
    return Array.from(set);
  }, [state.items]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return state.items;
    return state.items.filter((n) => (n.category || 'General') === selectedCategory);
  }, [state.items, selectedCategory]);

  return (
    <StorefrontShell>
      <section className="bg-[#FAF7F0] border-b border-[#E8DDC9] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center space-y-3">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#A6823F] font-semibold m-0">
            Maison Journal
          </p>
          <h1 className="font-luxury-serif text-4xl sm:text-5xl font-semibold text-[#252525] m-0">
            News &amp; Editorial Stories
          </h1>
          <p className="text-sm text-[#5C554B] max-w-2xl mx-auto m-0">
            Connected to the CMS News Management module (`/api/news`).
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
        {categories.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-[#E8DDC9] pb-4">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 text-xs capitalize border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#252525] text-white border-[#252525]'
                    : 'bg-[#FAF7F0] text-[#5C554B] border-[#E8DDC9]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {state.loading ? (
          <SectionSkeleton cards={3} />
        ) : state.requiresAuth ? (
          <EmptyState
            requiresAuth
            title="News Endpoint Requires Authorization"
            description="GET /api/news is currently protected by admin JWT authentication in backend/routes/news.js. Sign in as an admin to preview published articles, or review JEWELLERY_API_INTEGRATION_REPORT.md."
            ctaHref="/login"
            ctaLabel="Admin Sign In"
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No Articles Found"
            description="Create and activate news articles in the CMS News module to display them here."
            ctaHref="/Dashboard/news"
            ctaLabel="Manage News in CMS"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {filtered.map((article) => (
              <Link
                key={article._id}
                href={`/news/${article._id}`}
                className="group block border border-[#E8DDC9] bg-[#FAF7F0]/40 hover:border-[#C6A15B] transition-all no-underline overflow-hidden"
              >
                <LuxuryImage
                  src={article.imageUrl || article.ogImage}
                  alt={article.title}
                  containerClassName="w-full h-60"
                  className="group-hover:scale-105 transition-transform duration-700"
                />
                <div className="p-6 space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#A6823F] font-semibold">
                    <span>{article.category || 'Journal'}</span>
                    <span>
                      {article.publishedAt
                        ? new Date(article.publishedAt).toLocaleDateString()
                        : ''}
                    </span>
                  </div>
                  <h2 className="font-luxury-serif text-2xl font-semibold text-[#252525] group-hover:text-[#A6823F] m-0">
                    {article.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5C554B] line-clamp-3 m-0 leading-relaxed">
                    {article.excerpt || stripHtml(article.content)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}

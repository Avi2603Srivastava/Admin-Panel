'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { FiChevronLeft, FiChevronRight, FiArrowRight } from 'react-icons/fi';
import { getPublicSliders } from '../../../services/sliderService';
import { stripHtml } from '../../../services/storefrontApi';
import LuxuryImage from '../common/LuxuryImage';
import { HeroSkeleton } from '../common/LoadingSkeleton';
import ErrorState from '../common/ErrorState';
import EmptyState from '../common/EmptyState';

export default function HeroSlider() {
  const [sliders, setSliders] = useState([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getPublicSliders();
      setSliders(data);
      setIndex(0);
    } catch (err) {
      setError(err.message || 'Failed to load homepage sliders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getPublicSliders()
      .then((data) => {
        if (active) {
          setSliders(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load homepage sliders');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (sliders.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % sliders.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [sliders.length]);

  if (loading) return <HeroSkeleton />;

  if (error) {
    return (
      <section className="py-16 px-4 bg-[#FAF7F0] border-b border-[#E8DDC9]">
        <ErrorState
          title="Unable to Load Hero Showcase"
          message={error}
          onRetry={load}
        />
      </section>
    );
  }

  if (sliders.length === 0) {
    return (
      <section className="py-20 px-4 bg-[#FAF7F0] border-b border-[#E8DDC9]">
        <EmptyState
          title="No Published Hero Sliders Yet"
          description="Create and publish hero banners inside the CMS Sliders module to showcase your signature jewellery collections here."
          ctaHref="/Dashboard/sliders"
          ctaLabel="Manage Sliders in CMS"
        />
      </section>
    );
  }

  const current = sliders[index % sliders.length];
  const heading = current.title || current.name || 'Signature Collection';
  const summary = stripHtml(current.description || '');
  const ctaLink = (current.link || '').trim() || '/shop';
  const isExternal = /^https?:\/\//i.test(ctaLink);

  return (
    <section
      aria-label="Featured showcase"
      className="relative w-full h-[520px] sm:h-[600px] lg:h-[640px] bg-[#1C1A17] overflow-hidden border-b border-[#E8DDC9]"
    >
      <LuxuryImage
        src={current.image}
        alt={heading}
        priority
        sizes="100vw"
        containerClassName="w-full h-full"
        className="transition-transform duration-1000 ease-out scale-100"
      />

      {/* Luxury Charcoal Gradient Scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#1A1815]/80 via-[#1A1815]/45 to-transparent" />

      <div className="absolute inset-0 flex items-center">
        <div className="max-w-7xl mx-auto w-full px-6 sm:px-10 lg:px-14">
          <div className="max-w-xl space-y-5 text-white">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#E8DDC9] font-semibold m-0">
              High Jewellery Showcase
            </p>
            <h1 className="font-luxury-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-wide leading-[1.1] text-white m-0">
              {heading}
            </h1>
            {summary && (
              <p className="text-sm sm:text-base text-[#F5EFE6]/90 leading-relaxed line-clamp-3 m-0">
                {summary}
              </p>
            )}

            <div className="pt-2">
              {isExternal ? (
                <a
                  href={ctaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-7 py-3 bg-[#C6A15B] hover:bg-[#A6823F] text-[#252525] text-xs uppercase tracking-[0.22em] font-semibold transition-colors no-underline"
                >
                  <span>Discover More</span>
                  <FiArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <Link
                  href={ctaLink}
                  className="inline-flex items-center gap-2.5 px-7 py-3 bg-[#C6A15B] hover:bg-[#A6823F] text-[#252525] text-xs uppercase tracking-[0.22em] font-semibold transition-colors no-underline"
                >
                  <span>Discover More</span>
                  <FiArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      {sliders.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev - 1 + sliders.length) % sliders.length)}
            aria-label="Previous slide"
            className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/35 hover:bg-[#C6A15B] text-white border border-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <FiChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % sliders.length)}
            aria-label="Next slide"
            className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/35 hover:bg-[#C6A15B] text-white border border-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <FiChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2.5">
            {sliders.map((s, i) => (
              <button
                key={s._id || i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === index ? 'w-8 bg-[#C6A15B]' : 'w-2 bg-white/50 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

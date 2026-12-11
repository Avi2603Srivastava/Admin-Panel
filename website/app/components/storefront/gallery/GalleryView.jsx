'use client';

import { useEffect, useMemo, useState } from 'react';
import { FiPlay, FiX } from 'react-icons/fi';
import { getCmsImageGallery, getCmsVideoGallery } from '../../../services/galleryService';
import { stripHtml } from '../../../services/storefrontApi';
import LuxuryImage from '../common/LuxuryImage';
import EmptyState from '../common/EmptyState';
import { SectionSkeleton } from '../common/LoadingSkeleton';

export default function GalleryView() {
  const [tab, setTab] = useState('images');
  const [category, setCategory] = useState('all');
  const [imagesState, setImagesState] = useState({ items: [], requiresAuth: false, loading: true });
  const [videosState, setVideosState] = useState({ items: [], requiresAuth: false, loading: true });

  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([getCmsImageGallery(100), getCmsVideoGallery(100)])
      .then(([imgRes, vidRes]) => {
        if (!active) return;
        setImagesState({ ...imgRes, loading: false });
        setVideosState({ ...vidRes, loading: false });
      })
      .catch(() => {
        if (active) {
          setImagesState({ items: [], requiresAuth: false, loading: false });
          setVideosState({ items: [], requiresAuth: false, loading: false });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const currentState = tab === 'images' ? imagesState : videosState;

  const categories = useMemo(() => {
    const set = new Set(['all']);
    currentState.items.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [currentState.items]);

  const filteredItems = useMemo(() => {
    if (category === 'all') return currentState.items;
    return currentState.items.filter((i) => (i.category || 'General') === category);
  }, [currentState.items, category]);

  return (
    <div className="bg-white">
      <section className="bg-[#FAF7F0] border-b border-[#E8DDC9] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center space-y-3">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#A6823F] font-semibold m-0">
            Visual Archives
          </p>
          <h1 className="font-luxury-serif text-4xl sm:text-5xl font-semibold text-[#252525] m-0">
            Jewellery Lookbook &amp; Films
          </h1>
          <p className="text-sm text-[#5C554B] max-w-2xl mx-auto m-0">
            Connected to CMS Image Gallery (`/api/image-gallery`) and Video Gallery (`/api/video-gallery`).
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
        {/* Tabs + Category Filter */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DDC9] pb-4">
          <div className="flex items-center gap-2">
            {[
              { key: 'images', label: `Image Gallery (${imagesState.items.length})` },
              { key: 'videos', label: `Video Gallery (${videosState.items.length})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setCategory('all');
                }}
                className={`px-5 py-2.5 text-xs uppercase tracking-[0.18em] font-semibold border transition-colors cursor-pointer ${
                  tab === t.key
                    ? 'bg-[#252525] text-white border-[#252525]'
                    : 'bg-white text-[#252525] border-[#E8DDC9] hover:border-[#C6A15B]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-1.5 text-xs capitalize border transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#C6A15B] text-[#252525] border-[#C6A15B] font-semibold'
                      : 'bg-[#FAF7F0] text-[#5C554B] border-[#E8DDC9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        {currentState.loading ? (
          <SectionSkeleton cards={6} />
        ) : currentState.requiresAuth ? (
          <EmptyState
            requiresAuth
            title="Protected CMS Gallery Endpoint"
            description={`GET /api/${tab === 'images' ? 'image-gallery' : 'video-gallery'} currently requires admin JWT authentication. Sign in as an admin to preview published gallery assets, or review JEWELLERY_API_INTEGRATION_REPORT.md for enabling public read access.`}
            ctaHref="/login"
            ctaLabel="Admin Sign In"
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title={`No ${tab === 'images' ? 'Images' : 'Videos'} Found`}
            description="Upload and publish gallery items in the CMS Dashboard to display them here."
            ctaHref={tab === 'images' ? '/Dashboard/image-gallery' : '/Dashboard/video-gallery'}
            ctaLabel="Manage in CMS"
          />
        ) : tab === 'images' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((img) => (
              <button
                key={img._id}
                type="button"
                onClick={() => setLightboxImage(img)}
                className="group text-left border border-[#E8DDC9] bg-[#FAF7F0]/40 hover:border-[#C6A15B] overflow-hidden cursor-pointer transition-all"
              >
                <LuxuryImage
                  src={img.imageUrl}
                  alt={img.title}
                  containerClassName="w-full h-72"
                  className="group-hover:scale-105 transition-transform duration-700"
                />
                <div className="p-4">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#A6823F] font-semibold m-0">
                    {img.category || 'General'}
                  </p>
                  <h3 className="font-luxury-serif text-xl font-semibold text-[#252525] m-0 mt-1">
                    {img.title}
                  </h3>
                  {img.caption && (
                    <p className="text-xs text-[#5C554B] mt-1 m-0">{img.caption}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredItems.map((vid) => (
              <a
                key={vid._id}
                href={vid.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group block border border-[#E8DDC9] bg-[#FAF7F0]/40 hover:border-[#C6A15B] overflow-hidden no-underline"
              >
                <div className="relative h-60">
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
                <div className="p-5 space-y-1.5">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#A6823F] font-semibold m-0">
                    {vid.category || 'Film'}
                  </p>
                  <h3 className="font-luxury-serif text-xl font-semibold text-[#252525] m-0">
                    {vid.title}
                  </h3>
                  {vid.description && (
                    <p className="text-xs text-[#5C554B] line-clamp-2 m-0">
                      {stripHtml(vid.description)}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white border border-[#C6A15B]/50 p-3 sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close image preview"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 text-[#252525] flex items-center justify-center cursor-pointer"
            >
              <FiX className="w-5 h-5" />
            </button>
            <LuxuryImage
              src={lightboxImage.imageUrl}
              alt={lightboxImage.title}
              containerClassName="w-full h-[68vh]"
              className="object-contain bg-[#FAF7F0]"
            />
            <div className="pt-3 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-luxury-serif text-xl font-semibold text-[#252525] m-0">
                  {lightboxImage.title}
                </h3>
                {lightboxImage.caption && (
                  <p className="text-xs text-[#5C554B] m-0">{lightboxImage.caption}</p>
                )}
              </div>
              <span className="text-xs uppercase tracking-[0.2em] text-[#A6823F] font-semibold">
                {lightboxImage.category || 'Gallery'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FiHeart, FiShoppingBag, FiArrowLeft } from 'react-icons/fi';
import EmptyState from '../common/EmptyState';

export default function ProductDetailView({ productId }) {
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-[#5C554B] hover:text-[#C6A15B] no-underline"
        >
          <FiArrowLeft className="w-4 h-4" />
          <span>Back to Boutique</span>
        </Link>

        {/* Product Architecture Preview (Honest Missing Backend State) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Gallery Slot */}
          <div className="lg:col-span-6 space-y-3">
            <div className="h-[420px] sm:h-[500px] border border-[#E8DDC9] bg-[#FAF7F0] flex flex-col items-center justify-center p-8 text-center">
              <span className="font-luxury-serif text-4xl text-[#C6A15B] mb-3">✦</span>
              <p className="text-xs uppercase tracking-[0.24em] text-[#7A6B52] font-semibold m-0">
                Product Image Gallery Slot
              </p>
              <p className="text-xs text-[#7A6B52] mt-2 max-w-sm m-0">
                Requires Product media schema (`images[]`) from a dedicated Product Management API.
              </p>
            </div>
          </div>

          {/* Info & Action Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2 border-b border-[#E8DDC9] pb-5">
              <p className="text-[11px] uppercase tracking-[0.26em] text-[#A6823F] font-semibold m-0">
                Product Reference {productId ? `• #${productId}` : ''}
              </p>
              <h1 className="font-luxury-serif text-3xl sm:text-4xl font-semibold text-[#252525] m-0">
                Product Details Module Pending
              </h1>
              <p className="text-sm text-[#5C554B] m-0">
                Pricing, metal purity specifications, and stone variants require backend Product, Variant, Cart, and Wishlist APIs.
              </p>
            </div>

            {/* Variant & Quantity Controls (Disabled until backend exists) */}
            <div className="space-y-4 opacity-70">
              <div>
                <span className="block text-xs uppercase tracking-[0.2em] font-semibold text-[#252525] mb-2">
                  Available Variants (Metal / Size / Carat)
                </span>
                <p className="text-xs text-[#7A6B52] border border-dashed border-[#E8DDC9] p-3 m-0">
                  No variant API implemented (`GET /api/products/:id`).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="inline-flex items-center border border-[#E8DDC9]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2.5 text-sm text-[#252525] cursor-pointer"
                  >
                    −
                  </button>
                  <span className="px-4 py-2.5 text-sm font-semibold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3.5 py-2.5 text-sm text-[#252525] cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled
                  className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#252525] text-white text-xs uppercase tracking-[0.2em] font-semibold disabled:opacity-50 cursor-not-allowed"
                >
                  <FiShoppingBag className="w-4 h-4" />
                  <span>Add to Cart (API Pending)</span>
                </button>

                <button
                  type="button"
                  disabled
                  aria-label="Wishlist API pending"
                  className="p-3 border border-[#E8DDC9] text-[#252525] disabled:opacity-50 cursor-not-allowed"
                >
                  <FiHeart className="w-4 h-4" />
                </button>
              </div>
            </div>

            <EmptyState
              title="Missing E-Commerce APIs"
              description="To activate Add to Cart, Wishlist, Specifications, and Related Products, implement the Product, Variant, Cart, and Wishlist modules documented in JEWELLERY_MISSING_MODULES.md."
              ctaHref="/contact"
              ctaLabel="Request Bespoke Consultation"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

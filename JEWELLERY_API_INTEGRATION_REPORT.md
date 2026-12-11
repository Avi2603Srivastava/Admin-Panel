# Jewellery Website — API Integration Report

**Project:** Aurelia Atelier (`website/`) + CMS Admin Panel (`frontend/my-app/`) + Sunbeam CMS Backend (`backend/`)  
**Date:** 2026-12-09  
**Architecture:** Standalone Next.js App Router storefront in `website/` (port `3001` via `npm run dev`), completely separated from the CMS Admin Panel in `frontend/my-app/` (port `3000`).  
**Backend Constraint Honored:** Existing backend routes, controllers, models, and security middleware were **not modified**. No admin-only endpoints were exposed publicly, and no unauthenticated requests are sent to protected routes.

> **CORS Note for Local Dual-Frontend Development:** `backend/server.js` reads `FRONTEND_URL` as a comma-separated allowlist (defaulting to `http://localhost:3000`). Set `FRONTEND_URL=http://localhost:3000,http://localhost:3001` in `backend/.env` when running both `frontend/my-app` and `website` simultaneously.

---

## 1. CMS-to-Storefront Integration Verification Matrix

| CMS Module | Backend Endpoint(s) | Auth Requirement | Storefront Service | Frontend Component(s) | Integration Status | Notes / Observations |
|---|---|---|---|---|---|---|
| **Website Settings** | `GET /api/settings/public` | Public | `settingsService.js` (`getPublicWebsiteSettings`) | `StorefrontShell.jsx`, `AnnouncementBar.jsx`, `Navbar.jsx`, `Footer.jsx`, `app/about/page.jsx`, `app/contact/page.jsx` | **Connected (Live)** | Powers `siteName`, `tagline`, `maintenanceMode`, `logoUrl`, `contactEmail`, `phone`, `address`, `googleMapsUrl`, `socialLinks`, `footerText`, `copyrightText`. |
| **Menu Management** | `GET /api/menu` | Public | `menuService.js` (`getPublicMenuTree`) | `StorefrontShell.jsx`, `Navbar.jsx`, `Footer.jsx` | **Connected (Live)** | Filters `isActive !== false && isPublish !== false` client-side so unpublished/inactive menu nodes do not render publicly; supports 3-level nested dropdowns & maps custom URLs to storefront routes. |
| **Slider Management** | `GET /api/sliders?isActive=true&isPublish=true` | Public | `sliderService.js` (`getPublicSliders`) | `HeroSlider.jsx`, `HomeSections.jsx` | **Connected (Live)** | Renders Cloudinary hero banners, titles, sanitized descriptions, and CTA links; displays luxury empty state if 0 published sliders exist. |
| **Pages Management** | `GET /api/pages?isActive=true&isPublish=true` | Public | `pageService.js` (`getPublishedPages`, `getPageBySlugOrKeywords`) | `HomeSections.jsx`, `ShopView.jsx`, `app/about/page.jsx`, `app/contact/page.jsx`, `app/pages/[slug]/page.jsx` | **Connected (Live)** | Powers Featured Collections, Brand Story, About Us page, Contact page intro, and any dynamic `/pages/[slug]` route. HTML is sanitized via `sanitizeCmsHtml`. |
| **Contact Management** | `POST /api/contacts` | Public | `contactService.js` (`submitContactInquiry`, `subscribeNewsletter`) | `app/contact/page.jsx`, `Footer.jsx`, `HomeSections.jsx` | **Connected (Live)** | Saves contact inquiries & newsletter subscriptions into MongoDB (`Contact`). Outbound email notification in backend requires installing `nodemailer` (currently missing from `backend/package.json`). |
| **News Management** | `GET /api/news`, `GET /api/news/:id` | **Protected** (`protect` + `news`) | `newsService.js` (`getCmsNewsArticles`, `getCmsNewsById`) | `HomeSections.jsx`, `app/news/page.jsx`, `app/news/[id]/page.jsx` | **Auth-Aware (Admin Preview Live / Public Gated)** | `GET /api/news` requires JWT. Storefront never fires unauthenticated requests (`requiresAuth` guard); renders live articles when an admin JWT exists and an honest protected-endpoint state for unauthenticated visitors. |
| **Image Gallery** | `GET /api/image-gallery` | **Protected** (`protect` + `media`) | `galleryService.js` (`getCmsImageGallery`) | `HomeSections.jsx`, `GalleryView.jsx`, `app/about/page.jsx` | **Auth-Aware (Admin Preview Live / Public Gated)** | Requires JWT in `backend/routes/imageGallery.js:16`. Renders live Cloudinary gallery & category filters when authorized; clean gated state otherwise. |
| **Video Gallery** | `GET /api/video-gallery` | **Protected** (`protect` + `media`) | `galleryService.js` (`getCmsVideoGallery`) | `HomeSections.jsx`, `GalleryView.jsx` | **Auth-Aware (Admin Preview Live / Public Gated)** | Requires JWT in `backend/routes/videoGallery.js:16`. Renders live thumbnails & video links when authorized; clean gated state otherwise. |
| **Popup Management** | `GET /api/popups` | **Protected** (`protect` + `popup`) | `popupService.js` (`getCmsActivePopups`) | `PromoPopup.jsx` (via `StorefrontShell.jsx`) | **Auth-Aware (Admin Preview Live / Public Gated)** | Requires JWT in `backend/routes/popUp.js:24`. Filters active schedule (`startDate`/`endDate`), `showOnce`, and `position` when authorized. |
| **Attachments / Media Library** | `GET /api/media?resourceType=raw` | **Protected** (`protect` + `media`) | `mediaService.js` (`getCmsDownloadableCatalogues`) | `HomeSections.jsx` | **Auth-Aware (Admin Preview Live / Public Gated)** | Requires JWT in `backend/routes/attachement.js:39`. Displays downloadable catalogues when authorized. |
| **Authentication / Recent Activity** | `/api/auth/*`, `/api/recent-activity` | Admin Panel | `app/lib/api.js` (unchanged) | `/login`, `/Dashboard/*` | **Preserved Unchanged** | Existing Admin Panel functionality remains intact and accessible via `/Dashboard` and `/login`. |

---

## 2. Missing Public Read APIs & Backend Gaps Identified

1. **Protected Read Routes Blocking Public Storefront Visitors:**
   - `GET /api/news` & `GET /api/news/:id` (`backend/routes/news.js:18`)
   - `GET /api/image-gallery` (`backend/routes/imageGallery.js:16`)
   - `GET /api/video-gallery` (`backend/routes/videoGallery.js:16`)
   - `GET /api/popups` (`backend/routes/popUp.js:24`)
   - `GET /api/media` / `/api/attachments` (`backend/routes/attachement.js:39`)
   - *Impact:* Public visitors without an admin JWT cannot load News, Image Gallery, Video Gallery, Popups, or Downloadable Catalogues. To respect security and avoid modifying backend files without approval, `fetchProtectedApi` does not call these routes unless an admin token is present.
2. **Public Filtering Hardening Needed on `GET /api/pages`, `GET /api/sliders`, `GET /api/menu`:**
   - Currently, these public `GET` routes return all records unless filtered by query params (`?isActive=true&isPublish=true`), and `GET /api/pages/:id` / `GET /api/sliders/:id` / `GET /api/menu/:id` do not reject unpublished records server-side.
   - The frontend filters `isActive !== false && isPublish !== false` defensively, but server-side `/public` routes should enforce those flags.
3. **Absent E-Commerce & Testimonial APIs:**
   - No `Product`, `Category`, `Variant`, `Cart`, `Wishlist`, `Order`, `Payment`, or `Testimonial`/`Review` APIs exist. Consequently, `/shop`, `/product`, Best Sellers, New Arrivals, Shop by Category, and Customer Testimonials render transparent status/empty states with **zero dummy data**.
4. **Email Transport Dependency (`nodemailer`):**
   - `POST /api/contacts` saves inquiries to MongoDB cleanly, but email notifications fail silently (`emailNotified: false`) until `nodemailer` is added to `backend/package.json`.

---

## 3. Verification Checklist Results

- **Homepage Slider:** Fetches `GET /api/sliders?isActive=true&isPublish=true`, sorts by `sequence`/`order`, handles loading/error/empty states.
- **Navbar & Footer Navigation:** Fetches `GET /api/menu` once in `StorefrontShell.jsx`, filters published active items, renders nested dropdowns, and shares data with `Footer.jsx`.
- **Static & Dynamic Pages:** Fetches `GET /api/pages?isActive=true&isPublish=true` for Home collections, About Us (`/about`), Contact (`/contact`), Shop collections (`/shop`), and `/pages/[slug]`.
- **Gallery, News, Popups, Catalogues:** Strictly guarded by `getStoredToken()` in `fetchProtectedApi` — **zero** unauthorized requests sent by public visitors, and live CMS rendering when signed in as an admin.
- **Images & Fallbacks:** Cloudinary URLs use `next/image` optimization; non-Cloudinary URLs fall back cleanly with `unoptimized`; missing/broken images show a luxury fallback frame (`LuxuryImage.jsx`).
- **Hydration & Error Safety:** All dynamic fetches run cleanly with loading skeletons and error boundaries (`ErrorState.jsx` with Retry); API failures never crash the storefront.
- **No Unnecessary Calls:** `StorefrontShell` fetches `WebsiteSettings` and `Menu` once per mount and passes them to `AnnouncementBar`, `Navbar`, and `Footer`.

---

## 4. Recommendations

1. **Add Dedicated Public Read Endpoints (With Approval):** Expose `GET /api/news/public`, `GET /api/image-gallery/public`, `GET /api/video-gallery/public`, `GET /api/popups/public`, and `GET /api/media/public` that hardcode `{ isActive: true, isPublish: true }` server-side while keeping admin CRUD routes protected.
2. **Harden Existing Public `GET` Routes:** Enforce `{ isActive: true, isPublish: true }` on unauthenticated requests to `/api/menu`, `/api/pages`, and `/api/sliders`.
3. **Install `nodemailer` & Add Contact Rate Limiting:** Add `nodemailer` to `backend/package.json` and rate-limit `POST /api/contacts` to prevent newsletter/inquiry spam.
4. **Implement Jewellery E-Commerce Backend Modules:** Follow [JEWELLERY_MISSING_MODULES.md](./JEWELLERY_MISSING_MODULES.md) to activate the Shop, Product Details, Cart, Wishlist, and Checkout flows.

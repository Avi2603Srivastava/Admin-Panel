# Jewellery E-Commerce — Missing Functionality & Modules Report

**Project:** Aurelia Atelier (Luxury Jewellery Storefront) + Sunbeam CMS Backend  
**Date:** 2026-12-09  
**Basis:** Audit of `backend/models/models.js`, `backend/routes/*`, `backend/controllers/*`, and `API_DOCUMENTATION.md`.

---

## 1. Summary: Existing CMS Capabilities vs. Missing E-Commerce Modules

The existing backend is a **Content Management System (CMS)** with RBAC admin authentication, media uploads (Cloudinary), pages, menus, sliders, galleries, news, popups, SEO metadata, contact inquiries, and website settings.  
It does **not** currently include any e-commerce, catalog, customer, cart, order, payment, or tax/invoicing models or APIs.

| Module | Current Status | Existing Models / Endpoints | Required New Models, APIs & Frontend Work |
|---|---|---|---|
| **Authentication (Admin)** | **Implemented** | `Admin`, `/api/auth/*`, `/api/admins/*` | Already available for CMS admins. Separate Customer auth needed for shoppers. |
| **Pages, Menu, Sliders, Settings, Contacts** | **Implemented (Public)** | `Page`, `Menu`, `Slider`, `WebsiteSettings`, `Contact` | Already integrated into storefront Home, About, Contact, Navbar, Footer, Newsletter. |
| **News, Image/Video Gallery, Popups, Attachments** | **Implemented (Admin-Protected)** | `News`, `ImageGallery`, `VideoGallery`, `Popup`, `Attachment` | Needs public read endpoints (e.g., `/public` enforcing `isActive && isPublish`) so unauthenticated shoppers can view them. |
| **Product Management** | **Missing** | None | `Product` model + `/api/products` CRUD + public catalog listing/detail endpoints + Admin Dashboard CRUD UI. |
| **Product Categories** | **Missing** | None | `Category` model (hierarchical: Rings, Necklaces, Bridal, Earrings, Bracelets, etc.) + `/api/categories` + Shop filters. |
| **Product Variants** | **Missing** | None | `Variant` subdocument/collection (metal purity `18K`/`22K`/`24K`, metal color `Yellow`/`Rose`/`White Gold`/`Platinum`, ring size, diamond clarity/carat, weight, SKU, price delta). |
| **Inventory Management** | **Missing** | None | Stock count, SKU reservation, low-stock alerts, out-of-stock status, made-to-order lead time flags + atomic decrement on checkout. |
| **Shopping Cart** | **Missing** | None | `Cart` model (guest session ID + customer ID), `/api/cart` (`GET`, `POST /items`, `PATCH /items/:id`, `DELETE /items/:id`), live price/making-charge calculation. |
| **Wishlist** | **Missing** | None | `Wishlist` model + `/api/wishlist` (`GET`, `POST /toggle`, `DELETE /:productId`) + Product card/detail heart button integration. |
| **Customer Management** | **Missing** | None *(only `Admin` exists)* | `Customer` model (separate from `Admin`), `/api/customers/auth/*` (register/login/profile/saved addresses), order history UI. |
| **Orders Management** | **Missing** | None | `Order` model (line items, variant snapshot, metal rate snapshot, order status lifecycle `pending -> confirmed -> crafting -> insured_shipped -> delivered -> cancelled`) + admin & customer order endpoints. |
| **Payment Gateway** | **Missing** | None | Razorpay / Stripe integration (`/api/payments/create-intent`, `/api/payments/verify`, webhook signature verification, idempotency). |
| **Shipping Management** | **Missing** | None | Insured high-value courier rules, pin-code serviceability, shipping zones/rates, tracking number & delivery status updates. |
| **Coupons & Discounts** | **Missing** | None | `Coupon` model (code, percentage/flat/making-charge discount, min cart value, expiry, usage limits) + `/api/coupons/apply` + Admin CRUD. |
| **Product Reviews & Testimonials** | **Missing** | None | `Review` / `Testimonial` model (rating, verified purchase check, moderation `isApproved`, photos) + `/api/reviews` + `/api/testimonials`. |
| **GST & Invoicing** | **Missing** | None | India GST breakdown (3% GST on gold/jewellery + applicable GST on making charges/services), HSN codes (`7113`), sequential invoice numbering, PDF invoice generator. |

---

## 2. Detailed Specification of Required New Backend Modules

### 2.1 Product Management, Categories & Variants
- **Collections Needed:**
  - `Category`: `name`, `slug`, `parent`, `imageUrl`, `description`, `sequence`, `isActive`, `isPublish`.
  - `Product`: `title`, `slug`, `sku`, `category`, `collectionTag` (e.g., Bridal, Heritage, Everyday), `shortDescription`, `description`, `images[]` (Cloudinary URLs + `publicId`), `metalType` (Gold, Platinum, Silver), `purity` (18K, 22K, 24K), `grossWeightGrams`, `netWeightGrams`, `gemstoneDetails` (carat, cut, clarity, certification like IGI/GIA/BIS Hallmark), `basePrice`, `makingCharges`, `gstRate` (default `3%`), `isFeatured`, `isBestSeller`, `isNewArrival`, `isActive`, `isPublish`, SEO fields (`metaTitle`, `metaDescription`, `ogImage`).
  - `ProductVariant`: `productId`, `sku`, `size`, `metalColor`, `purity`, `carat`, `priceOverride` / `priceAdjustment`, `stockQty`, `isActive`.
- **Required APIs:**
  - Public: `GET /api/products/public` (pagination, `category`, `minPrice`, `maxPrice`, `metal`, `purity`, `sort`, `search`), `GET /api/products/public/:slug`, `GET /api/categories/public`.
  - Admin (`protect` + `requirePermission('products')`): Full CRUD + Cloudinary multi-image upload + variant management.

### 2.2 Inventory Management
- Atomic stock decrement (`findOneAndUpdate({ _id, stockQty: { $gte: qty } }, { $inc: { stockQty: -qty } })`) during order placement.
- `isMadeToOrder` boolean + `leadTimeDays` for bespoke jewellery that isn't stocked in fixed quantities.
- Admin low-stock alerts on `/Dashboard`.

### 2.3 Customer Management, Cart & Wishlist
- **Customer Auth:** Separate `Customer` collection and JWT/cookie secret or `tokenType: 'customer'` claim so a shopper token can **never** access `/api/admins` or CMS admin routes.
- **Cart (`/api/cart`):** Server-side price calculation (never trust client-submitted prices!), quantity updates, coupon application, and GST summary.
- **Wishlist (`/api/wishlist`):** Add/remove/list saved jewellery items synced across devices for logged-in customers.

### 2.4 Orders, Payments, Shipping & Coupons
- **Coupons (`/api/coupons`):** Server-side validation of expiry, active status, min order value, per-user limit, and discount caps.
- **Payment Gateway (`/api/payments`):** Razorpay / Stripe order creation + HMAC webhook verification (`raw` body middleware) before marking `Order.paymentStatus = 'paid'`.
- **Shipping (`/api/shipping`):** Pin-code serviceability check, insured transit fee calculation, AWB/tracking ID storage, and shipment status notifications.

### 2.5 Product Reviews & Testimonials
- **Reviews (`/api/reviews`):** Verified-buyer badge (`Order` lookup), admin moderation (`isApproved`), average rating aggregation on `Product`.
- **Testimonials (`/api/testimonials`):** Curated client stories displayed on the Home page.

### 2.6 GST & Invoicing
- **Tax Calculation:** Line-item HSN code (`7113` for articles of jewellery), CGST/SGST vs IGST split based on customer billing/shipping state vs boutique state, making-charge tax calculation, and rounding rules.
- **Invoicing:** Auto-generated sequential invoice number (`INV-YYYY-XXXX`), persisted invoice snapshot on `Order`, and downloadable PDF invoice endpoint (`GET /api/orders/:id/invoice`).

---

## 3. Recommended Implementation Sequence

1. **Phase A (Public CMS Read Endpoints):** Add `/public` read endpoints for `News`, `ImageGallery`, `VideoGallery`, `Popup`, and `Attachment` (brochures) enforcing `isActive: true, isPublish: true`.
2. **Phase B (Catalog Core):** Implement `Category`, `Product`, `ProductVariant`, and `Inventory` models + Admin Dashboard UI + connect `/shop` and `/product/[id]`.
3. **Phase C (Customer & Shopping Flow):** Implement `Customer` auth, `Cart`, `Wishlist`, and `Coupon` APIs.
4. **Phase D (Checkout & Compliance):** Implement `Order`, Razorpay/Stripe payment verification + webhooks, insured `Shipping`, and `GST`/PDF Invoicing.
5. **Phase E (Social Proof):** Implement `Review` and `Testimonial` modules.

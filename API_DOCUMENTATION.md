# Complete API Documentation

**Project:** Sunbeam CMS / Admin Panel (`sunbeam-admin-backend` + Next.js Frontend)  
**Audit Date:** 2026-12-09  
**Backend Entry Point:** `backend/server.js`  
**Base URL:** `http://localhost:5000` (configured via `PORT` / `NEXT_PUBLIC_API_URL`)  
**Total Unique Endpoints:** **98** (106 mounted paths when counting the `/api/attachments` alias of `/api/media`)

---

## Global Conventions

### Authentication & Authorization
- **JWT Bearer Token:** Protected routes require `Authorization: Bearer <token>` verified by `protect` (`backend/middleware/auth.js:61-138`).
- **Role-Based Access Control (RBAC):**
  - `restrictTo(...roles)` (`backend/middleware/auth.js:140-150`) restricts by `Admin.role` (`superadmin`, `admin`, `editor`, `viewer`).
  - `requirePermission(moduleKey)` (`backend/middleware/auth.js:152-174`) checks resolved module permissions (`backend/utils/rbac.js`) and blocks `viewer` from non-`GET` methods (`403 Forbidden`).
- **Standard Error Responses:**
  - `400 Bad Request` – Validation/Multer/Mongoose error: `{ "success": false, "message": "..." }`
  - `401 Unauthorized` – Missing/invalid/expired JWT or deleted user: `{ "success": false, "message": "..." }`
  - `403 Forbidden` – Inactive account, missing permission, viewer write attempt, or CORS origin error
  - `404 Not Found` – Resource not found
  - `429 Too Many Requests` – Login/forgot-password rate limit exceeded (`10` attempts / `15 min` per `ip:email`)
  - `500 Internal Server Error` – Unhandled server/database error (generic message in `production`)
  - `503 Service Unavailable` – Database not connected (`protect` / `/api/health`) or email transport unavailable

---

## Master Endpoint Index (Module-Wise)

| Module | Method | Endpoint | Authentication | Controller | Database Model | Status |
|---|---|---|---|---|---|---|
| Authentication | POST | `/api/auth/login` | No | Inline (`authRoutes.js`) | `Admin`, `RecentActivity` | Implemented |
| Authentication | POST | `/api/auth/register` | Conditional (Public if 0 admins; `superadmin` after) | Inline (`authRoutes.js`) | `Admin` | Implemented |
| Profile Management | GET | `/api/auth/me` | Yes | Inline (`authRoutes.js`) | `Admin` | Implemented |
| Profile Management | PUT | `/api/auth/profile` | Yes | Inline (`authRoutes.js`) | `Admin`, `RecentActivity` | Implemented |
| Authentication | PUT | `/api/auth/change-password` | Yes | Inline (`authRoutes.js`) | `Admin`, `RecentActivity` | Implemented |
| Authentication | POST | `/api/auth/forgot-password` | No | Inline (`authRoutes.js`) | `Admin`, `RecentActivity` | Partially Implemented (missing `nodemailer` dep) |
| Authentication | POST | `/api/auth/reset-password/:token` | No | `handleResetPassword` (`authRoutes.js`) | `Admin`, `RecentActivity` | Implemented |
| Authentication | POST | `/api/auth/reset-password` | No | `handleResetPassword` (`authRoutes.js`) | `Admin`, `RecentActivity` | Implemented |
| User / Admin Management | GET | `/api/admins/roles` | Yes (`admins`) | Inline (`admins.js`) | None (Static RBAC config) | Implemented |
| User / Admin Management | GET | `/api/admins` | Yes (`admins`) | Inline (`admins.js`) | `Admin` | Implemented |
| User / Admin Management | POST | `/api/admins` | Yes (`admins`) | Inline (`admins.js`) | `Admin`, `RecentActivity` | Implemented |
| User / Admin Management | PUT | `/api/admins/:id` | Yes (`admins`) | Inline (`admins.js`) | `Admin`, `RecentActivity` | Implemented |
| User / Admin Management | PATCH | `/api/admins/:id/toggle` | Yes (`admins`) | Inline (`admins.js`) | `Admin`, `RecentActivity` | Implemented |
| User / Admin Management | PUT | `/api/admins/:id/reset-password` | Yes (`admins`) | Inline (`admins.js`) | `Admin`, `RecentActivity` | Implemented |
| User / Admin Management | DELETE | `/api/admins/:id` | Yes (`admins`) | Inline (`admins.js`) | `Admin`, `RecentActivity` | Implemented |
| Dashboard | GET | `/api/dashboard/stats` | Yes (`dashboard`) | Inline (`dashboard.js`) | All 12 content/admin models | Implemented |
| Dashboard | GET | `/api/dashboard/recent` | Yes (`dashboard`) | Inline (`dashboard.js`) | `News`, `ImageGallery`, `RecentActivity` | Implemented |
| Menu Management | GET | `/api/menu` | No | Inline (`menu.js`) | `Menu` | Implemented |
| Menu Management | GET | `/api/menu/flat` | No | Inline (`menu.js`) | `Menu` | Implemented |
| Menu Management | GET | `/api/menu/:id` | No | Inline (`menu.js`) | `Menu` | Implemented |
| Menu Management | POST | `/api/menu` | Yes (`menu`) | Inline (`menu.js`) | `Menu`, `RecentActivity` | Implemented (minor status-code bug) |
| Menu Management | PUT | `/api/menu/:id` | Yes (`menu`) | Inline (`menu.js`) | `Menu`, `RecentActivity` | Implemented |
| Menu Management | DELETE | `/api/menu/:id` | Yes (`menu`) | Inline (`menu.js`) | `Menu`, `RecentActivity` | Implemented |
| Pages Management | GET | `/api/pages` | No | `crudFactory.getAll` | `Page` | Implemented |
| Pages Management | GET | `/api/pages/:id` | No | `crudFactory.getOne` | `Page` | Implemented |
| Pages Management | POST | `/api/pages` | Yes (`pages`) | Inline (`page.js`) | `Page`, `RecentActivity` | Implemented |
| Pages Management | PUT | `/api/pages/:id` | Yes (`pages`) | Inline (`page.js`) | `Page`, `RecentActivity` | Implemented |
| Pages Management | PATCH | `/api/pages/:id/toggle` | Yes (`pages`) | `crudFactory.toggleStatus` | `Page`, `RecentActivity` | Implemented |
| Pages Management | DELETE | `/api/pages/:id` | Yes (`pages`) | `crudFactory.remove` | `Page`, `RecentActivity` | Implemented |
| News Management | GET | `/api/news` | Yes (`news`) | `crudFactory.getAll` | `News` | Implemented |
| News Management | GET | `/api/news/:id` | Yes (`news`) | `crudFactory.getOne` | `News` | Implemented |
| News Management | POST | `/api/news` | Yes (`news`) | Inline (`news.js`) | `News`, `RecentActivity` | Implemented |
| News Management | PUT | `/api/news/:id` | Yes (`news`) | Inline (`news.js`) | `News`, `RecentActivity` | Implemented |
| News Management | PATCH | `/api/news/:id/toggle` | Yes (`news`) | `crudFactory.toggleStatus` | `News`, `RecentActivity` | Implemented |
| News Management | PATCH | `/api/news/:id/feature` | Yes (`news`) | Inline (`news.js`) | `News`, `RecentActivity` | Implemented |
| News Management | DELETE | `/api/news/:id` | Yes (`news`) | `crudFactory.remove` | `News`, `RecentActivity` | Implemented |
| Slider Management | GET | `/api/sliders` | No | `crudFactory.getAll` | `Slider` | Implemented |
| Slider Management | GET | `/api/sliders/:id` | No | `crudFactory.getOne` | `Slider` | Implemented |
| Slider Management | POST | `/api/sliders` | Yes (`sliders`) | Inline (`slider.js`) | `Slider`, `RecentActivity` | Implemented |
| Slider Management | PUT | `/api/sliders/:id` | Yes (`sliders`) | Inline (`slider.js`) | `Slider`, `RecentActivity` | Implemented |
| Slider Management | POST | `/api/sliders/reorder` | Yes (`sliders`) | Inline (`slider.js`) | `Slider`, `RecentActivity` | Implemented |
| Slider Management | PATCH | `/api/sliders/:id/toggle` | Yes (`sliders`) | `crudFactory.toggleStatus` | `Slider`, `RecentActivity` | Implemented |
| Slider Management | DELETE | `/api/sliders/:id` | Yes (`sliders`) | Inline (`slider.js`) | `Slider`, `RecentActivity` | Implemented |
| Image Gallery | GET | `/api/image-gallery` | Yes (`media`) | `crudFactory.getAll` | `ImageGallery` | Implemented |
| Image Gallery | GET | `/api/image-gallery/:id` | Yes (`media`) | `crudFactory.getOne` | `ImageGallery` | Implemented |
| Image Gallery | POST | `/api/image-gallery` | Yes (`media`) | Inline (`imageGallery.js`) | `ImageGallery`, `RecentActivity` | Implemented |
| Image Gallery | POST | `/api/image-gallery/bulk` | Yes (`media`) | Inline (`imageGallery.js`) | `ImageGallery`, `RecentActivity` | Implemented |
| Image Gallery | PUT | `/api/image-gallery/:id` | Yes (`media`) | Inline (`imageGallery.js`) | `ImageGallery`, `RecentActivity` | Implemented |
| Image Gallery | PATCH | `/api/image-gallery/:id/toggle` | Yes (`media`) | `crudFactory.toggleStatus` | `ImageGallery`, `RecentActivity` | Implemented |
| Image Gallery | DELETE | `/api/image-gallery/:id` | Yes (`media`) | `crudFactory.remove` | `ImageGallery`, `RecentActivity` | Implemented |
| Video Gallery | GET | `/api/video-gallery` | Yes (`media`) | `crudFactory.getAll` | `VideoGallery` | Implemented |
| Video Gallery | GET | `/api/video-gallery/:id` | Yes (`media`) | `crudFactory.getOne` | `VideoGallery` | Implemented |
| Video Gallery | POST | `/api/video-gallery` | Yes (`media`) | Inline (`videoGallery.js`) | `VideoGallery`, `RecentActivity` | Implemented |
| Video Gallery | PUT | `/api/video-gallery/:id` | Yes (`media`) | Inline (`videoGallery.js`) | `VideoGallery`, `RecentActivity` | Implemented |
| Video Gallery | PATCH | `/api/video-gallery/:id/toggle` | Yes (`media`) | `crudFactory.toggleStatus` | `VideoGallery`, `RecentActivity` | Implemented |
| Video Gallery | DELETE | `/api/video-gallery/:id` | Yes (`media`) | `crudFactory.remove` | `VideoGallery`, `RecentActivity` | Implemented |
| Facebook Gallery | GET | `/api/fb-gallery` | Yes (`media`) | `crudFactory.getAll` | `FbGallery` | Implemented |
| Facebook Gallery | GET | `/api/fb-gallery/:id` | Yes (`media`) | `crudFactory.getOne` | `FbGallery` | Implemented |
| Facebook Gallery | POST | `/api/fb-gallery` | Yes (`media`) | `crudFactory.create` | `FbGallery`, `RecentActivity` | Implemented |
| Facebook Gallery | PUT | `/api/fb-gallery/:id` | Yes (`media`) | `crudFactory.update` | `FbGallery`, `RecentActivity` | Implemented |
| Facebook Gallery | PATCH | `/api/fb-gallery/:id/toggle` | Yes (`media`) | `crudFactory.toggleStatus` | `FbGallery`, `RecentActivity` | Implemented |
| Facebook Gallery | DELETE | `/api/fb-gallery/:id` | Yes (`media`) | `crudFactory.remove` | `FbGallery`, `RecentActivity` | Implemented |
| Popup Management | GET | `/api/popups` | Yes (`popup`) | `crudFactory.getAll` | `Popup` | Implemented |
| Popup Management | GET | `/api/popups/:id` | Yes (`popup`) | `crudFactory.getOne` | `Popup` | Implemented |
| Popup Management | POST | `/api/popups` | Yes (`popup`) | Inline (`popUp.js`) | `Popup`, `RecentActivity` | Implemented |
| Popup Management | PUT | `/api/popups/:id` | Yes (`popup`) | Inline (`popUp.js`) | `Popup`, `RecentActivity` | Implemented |
| Popup Management | PATCH | `/api/popups/:id/toggle` | Yes (`popup`) | `crudFactory.toggleStatus` | `Popup`, `RecentActivity` | Implemented |
| Popup Management | DELETE | `/api/popups/:id` | Yes (`popup`) | `crudFactory.remove` | `Popup`, `RecentActivity` | Implemented |
| Attachments / Media Library | GET | `/api/media` *(alias `/api/attachments`)* | Yes (`media`) | Inline (`attachement.js`) | `Attachment` | Implemented |
| Attachments / Media Library | GET | `/api/media/cms-assets` *(alias `/api/attachments/cms-assets`)* | Yes (`media`) | Inline (`attachement.js`) | `ImageGallery`, `Slider` | Implemented |
| Attachments / Media Library | GET | `/api/media/:id` *(alias `/api/attachments/:id`)* | Yes (`media`) | `crudFactory.getOne` | `Attachment` | Implemented |
| Attachments / Media Library | POST | `/api/media` *(alias `/api/attachments`)* | Yes (`media`) | Inline (`attachement.js`) | `Attachment`, `RecentActivity` | Implemented |
| Attachments / Media Library | POST | `/api/media/bulk` *(alias `/api/attachments/bulk`)* | Yes (`media`) | Inline (`attachement.js`) | `Attachment`, `RecentActivity` | Implemented |
| Attachments / Media Library | PUT | `/api/media/:id` *(alias `/api/attachments/:id`)* | Yes (`media`) | Inline (`attachement.js`) | `Attachment`, `RecentActivity` | Implemented |
| Attachments / Media Library | PATCH | `/api/media/:id/toggle` *(alias `/api/attachments/:id/toggle`)* | Yes (`media`) | `crudFactory.toggleStatus` | `Attachment`, `RecentActivity` | Implemented |
| Attachments / Media Library | DELETE | `/api/media/:id` *(alias `/api/attachments/:id`)* | Yes (`media`) | Inline (`attachement.js`) | `Attachment`, `RecentActivity` | Implemented |
| Recent Activity | GET | `/api/recent-activity` | Yes (`activity_logs`) | Inline (`recentActivity.js`) | `RecentActivity` | Implemented |
| Recent Activity | GET | `/api/recent-activity/:id` | Yes (`activity_logs`) | `crudFactory.getOne` | `RecentActivity` | Implemented |
| Recent Activity | POST | `/api/recent-activity` | Yes (`activity_logs`) | Inline (`recentActivity.js`) | `RecentActivity` | Implemented |
| Recent Activity | PUT | `/api/recent-activity/:id` | Yes (`activity_logs`) | Inline (`recentActivity.js`) | `RecentActivity` | Implemented |
| Recent Activity | PATCH | `/api/recent-activity/:id/toggle` | Yes (`activity_logs`) | `crudFactory.toggleStatus` | `RecentActivity` | Implemented |
| Recent Activity | DELETE | `/api/recent-activity/:id` | Yes (`activity_logs` + `superadmin`/`admin`) | `crudFactory.remove` | `RecentActivity` | Implemented |
| SEO Management | GET | `/api/seo/overview` | Yes (`seo`) | Inline (`seo.js`) | `WebsiteSettings`, `Page`, `News` | Implemented |
| SEO Management | PUT | `/api/seo/global` | Yes (`seo`) | Inline (`seo.js`) | `WebsiteSettings`, `RecentActivity` | Implemented |
| SEO Management | PUT | `/api/seo/page/:id` | Yes (`seo`) | Inline (`seo.js`) | `Page`, `RecentActivity` | Implemented |
| SEO Management | PUT | `/api/seo/news/:id` | Yes (`seo`) | Inline (`seo.js`) | `News`, `RecentActivity` | Implemented |
| SEO Management | GET | `/api/seo/sitemap-preview` | Yes (`seo`) | Inline (`seo.js`) | `WebsiteSettings`, `Page`, `News` | Implemented |
| Contact Management | POST | `/api/contacts` | No | Inline (`contacts.js`) | `Contact`, `WebsiteSettings`, `RecentActivity` | Implemented (email requires `nodemailer`) |
| Contact Management | GET | `/api/contacts` | Yes (`contacts`) | Inline (`contacts.js`) | `Contact` | Implemented |
| Contact Management | GET | `/api/contacts/:id` | Yes (`contacts`) | Inline (`contacts.js`) | `Contact` | Implemented |
| Contact Management | PATCH | `/api/contacts/:id/status` | Yes (`contacts`) | Inline (`contacts.js`) | `Contact`, `RecentActivity` | Implemented |
| Contact Management | POST | `/api/contacts/:id/reply` | Yes (`contacts`) | Inline (`contacts.js`) | `Contact`, `RecentActivity` | Implemented (email requires `nodemailer`) |
| Contact Management | DELETE | `/api/contacts/:id` | Yes (`contacts`) | Inline (`contacts.js`) | `Contact`, `RecentActivity` | Implemented |
| Website Settings | GET | `/api/settings/public` | No | Inline (`settings.js`) | `WebsiteSettings` | Implemented |
| Website Settings | GET | `/api/settings` | Yes (`settings`) | Inline (`settings.js`) | `WebsiteSettings` | Implemented |
| Website Settings | PUT | `/api/settings` | Yes (`settings`) | Inline (`settings.js`) | `WebsiteSettings`, `RecentActivity` | Implemented |
| Website Settings | POST | `/api/settings/upload-asset` | Yes (`settings`) | Inline (`settings.js`) | `WebsiteSettings`, `RecentActivity` | Implemented |
| System / Health | GET | `/api/health` | No | Inline (`server.js`) | None (checks `mongoose.connection`) | Implemented |

---

## Detailed Module-by-Module Specification

### 1. Authentication & Profile Management
- **Mount:** `/api/auth` (`backend/server.js:43`)
- **Route File:** `backend/routes/authRoutes.js`
- **Database Models:** `Admin` (`backend/models/models.js:5-75`), `RecentActivity`
- **Unused Legacy Files:** `backend/controllers/authController.js` & `backend/models/admin.js` (ESM syntax, unmounted in `server.js`, incomplete)

#### 1.1 `POST /api/auth/login` (`authRoutes.js:55-111`)
- **Middleware:** `loginRateLimiter`
- **Auth / Roles:** Public (rejects `isActive === false` with `403`)
- **Request Params / Query:** None
- **Request Body:** `{ email: string (required), password: string (required) }`
- **Response (`200`):** `{ success: true, token, user: { id, name, firstName, lastName, email, phone, profileImage, role, isActive, permissions } }`
- **Errors:** `400` missing fields, `401` invalid credentials, `403` inactive account, `429` rate limited, `500` server error

#### 1.2 `POST /api/auth/register` (`authRoutes.js:125-255`)
- **Middleware:**
  - Bootstrap path (`authRoutes.js:141`): `checkBootstrapRegistration` (active only when `Admin.countDocuments() === 0`; creates `role: 'superadmin'`)
  - Standard path (`authRoutes.js:209`): `protect`, `restrictTo('superadmin')` (always assigns `role: 'admin'`)
- **Auth / Roles:** Conditional (Public for initial 1st account bootstrap; `superadmin` only thereafter)
- **Request Body:** `{ firstName: string (required), lastName: string (required), email: string (required), password: string (required) }`
- **Response (`201`):** `{ success: true, token, user: { id, name, firstName, lastName, email, profileImage, role } }`
- **Errors:** `400` missing fields / email already registered, `401`/`403` unauthorized post-bootstrap, `409` bootstrap already in progress, `500` server error

#### 1.3 `GET /api/auth/me` (`authRoutes.js:258-292`)
- **Module:** Profile Management
- **Middleware:** `protect`
- **Auth / Roles:** Any authenticated active admin
- **Response (`200`):** `{ success: true, user: <AdminDoc + name, permissions, isActive>, data: { id, name, firstName, lastName, email, phone, profileImage, role, isActive, permissions, lastLogin } }`
- **Errors:** `401` unauthenticated, `404` user not found, `500` server error

#### 1.4 `PUT /api/auth/profile` (`authRoutes.js:295-373`)
- **Module:** Profile Management
- **Middleware:** `protect`, `imageUpload.single('profileImage')` (5 MB max; `jpeg`, `png`, `gif`, `webp`, `svg+xml`)
- **Auth / Roles:** Any authenticated active admin (updates own profile)
- **Request Body (`multipart/form-data` or `application/json`):** `{ firstName?, lastName?, phone?, removeProfileImage?: boolean|'true', profileImage?: File }`
- **Response (`200`):** `{ success: true, message: "Profile updated successfully", user: userPayload, data: userPayload }`
- **Errors:** `400` empty first/last name or invalid image, `401` unauthenticated, `404` user not found, `500` server error

#### 1.5 `PUT /api/auth/change-password` (`authRoutes.js:376-405`)
- **Middleware:** `protect`
- **Auth / Roles:** Any authenticated active admin
- **Request Body:** `{ currentPassword: string (required), newPassword: string (required, min 6 chars) }`
- **Response (`200`):** `{ success: true, message: "Password updated successfully" }`
- **Errors:** `400` invalid length or incorrect current password, `401` unauthenticated, `404` user not found, `500` server error

#### 1.6 `POST /api/auth/forgot-password` (`authRoutes.js:408-478`)
- **Middleware:** `loginRateLimiter`
- **Auth / Roles:** Public
- **Request Body:** `{ email: string (required) }`
- **Response (`200`):** `{ success: true, message: "If an account matches that email, a password reset link has been sent." }`
- **Errors:** `400` missing email, `429` rate limit, `503` email delivery failed / transport unavailable (`nodemailer` is not in `backend/package.json`), `500` server error
- **Status:** **Partially Implemented / Runtime Blocked** (`nodemailer` dependency missing in `backend/package.json`)

#### 1.7 `POST /api/auth/reset-password/:token` (`authRoutes.js:481-532`)
- **Middleware:** None
- **Auth / Roles:** Public (valid single-use SHA-256 token with 15m TTL)
- **Request Params:** `token` (raw reset token)
- **Request Body:** `{ password: string (required, min 6 chars) }`
- **Response (`200`):** `{ success: true, message: "Password has been reset successfully. You can now log in." }`
- **Errors:** `400` missing token, short password, or invalid/expired token, `500` server error

#### 1.8 `POST /api/auth/reset-password` (`authRoutes.js:481-533`)
- **Middleware:** None
- **Auth / Roles:** Public
- **Request Body:** `{ token: string (required), password: string (required, min 6 chars) }`
- **Response (`200`) / Errors:** Identical to `1.7`

---

### 2. User / Admin Management & RBAC
- **Mount:** `/api/admins` (`backend/server.js:63`)
- **Route File:** `backend/routes/admins.js`
- **Router Middleware:** `protect`, `requirePermission('admins')` (`admins.js:12`)
- **Database Model:** `Admin`, `RecentActivity`

| Endpoint | Line | Params / Query | Body | Response (`200`/`201`) | Key Errors |
|---|---|---|---|---|---|
| `GET /api/admins/roles` | `admins.js:24` | None | None | `{ success: true, data: { permissions, roles } }` | `401`, `403` |
| `GET /api/admins` | `admins.js:40` | Query: `search`, `role`, `isActive` | None | `{ success: true, data: [serializedAdmin] }` | `401`, `403`, `500` |
| `POST /api/admins` | `admins.js:63` | None | `{ firstName, lastName, email, phone?, password (min 6), role?, permissions?, isActive? }` | `201`: `{ success: true, data: serializedAdmin }` | `400` validation/dup email, `403` non-superadmin creating superadmin |
| `PUT /api/admins/:id` | `admins.js:136` | Param: `id` | `{ firstName?, lastName?, email?, phone?, role?, permissions?, isActive? }` | `{ success: true, data: serializedAdmin }` | `400` last superadmin / self-deactivate / dup email, `403` modifying/assigning superadmin, `404` |
| `PATCH /api/admins/:id/toggle` | `admins.js:229` | Param: `id` | None | `{ success: true, data: serializedAdmin }` | `400` self-deactivate or last superadmin, `404`, `500` |
| `PUT /api/admins/:id/reset-password` | `admins.js:272` | Param: `id` | `{ newPassword (min 6) }` | `{ success: true, message: "Password reset successfully" }` | `400` short password, `403` non-superadmin resetting superadmin, `404` |
| `DELETE /api/admins/:id` | `admins.js:309` | Param: `id` | None | `{ success: true, message: "Administrator deleted successfully" }` | `400` self-delete or last superadmin, `403` non-superadmin deleting superadmin, `404`, `500` |

---

### 3. Dashboard
- **Mount:** `/api/dashboard` (`backend/server.js:59`)
- **Route File:** `backend/routes/dashboard.js`
- **Router Middleware:** `protect`, `requirePermission('dashboard')` (`dashboard.js:12`)
- **Models:** `Menu`, `Page`, `ImageGallery`, `VideoGallery`, `FbGallery`, `Popup`, `Attachment`, `RecentActivity`, `Slider`, `News`, `Contact`, `Admin`

- **`GET /api/dashboard/stats`** (`dashboard.js:15-93`)
  - **Params/Query/Body:** None
  - **Response (`200`):** `{ success: true, data: { totalPages, totalNews, totalMenus, totalSliders, totalImages, totalVideos, totalPopups, totalMedia, totalContacts, newContacts, totalAdmins, totalActivities, menus, pages, images, videos, fbAlbums, popups, attachments, activities, sliders, news, contacts } }`
  - **Errors:** `401`, `403`, `500`
- **`GET /api/dashboard/recent`** (`dashboard.js:96-108`)
  - **Params/Query/Body:** None
  - **Response (`200`):** `{ success: true, data: { recentNews (limit 5), recentImages (limit 5), recentActivities (limit 5) } }`
  - **Errors:** `401`, `403`, `500`

---

### 4. Menu Management
- **Mount:** `/api/menu` (`backend/server.js:44`)
- **Route File:** `backend/routes/menu.js`
- **Database Model:** `Menu` (`backend/models/models.js:78-124`), `RecentActivity`

| Endpoint | Line | Auth / Permission | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/menu` | `menu.js:40` | Public | None | None | `{ success: true, data: MenuTree[] }` (sorted by `sequence`) | `500` |
| `GET /api/menu/flat` | `menu.js:51` | Public | None | None | `{ success: true, data: Menu[] }` | `500` |
| `GET /api/menu/:id` | `menu.js:62` | Public | Param: `id` | None | `{ success: true, data: Menu }` | `404`, `500` |
| `POST /api/menu` | `menu.js:77` | `protect`, `requirePermission('menu')` | None | `{ name*, parent?, sequence?, customUrl?, link?, isActive* (bool), isPublish* (bool) }` | `201`: `{ success: true, data: Menu }` | `200` with `{success:false}` if non-bool status, `400` parent not found / >3 levels / validation |
| `PUT /api/menu/:id` | `menu.js:142` | `protect`, `requirePermission('menu')` | Param: `id` | Any `Menu` fields (`req.body`) | `{ success: true, data: Menu }` | `400`, `401`, `403`, `404` |
| `DELETE /api/menu/:id` | `menu.js:163` | `protect`, `requirePermission('menu')` | Param: `id` | None (cascades descendants) | `{ success: true, message: "Deleted N item(s)" }` | `401`, `403`, `500` |

---

### 5. Pages Management
- **Mount:** `/api/pages` (`backend/server.js:45`)
- **Route File:** `backend/routes/page.js`
- **Controller:** `crudFactory(Page, { searchFields: ['pageTitle', 'pageHeading', 'customUrl'], moduleName: 'Pages' })` + inline `POST`/`PUT`
- **Database Model:** `Page` (`backend/models/models.js:127-233`), `RecentActivity`

| Endpoint | Line | Middleware / Auth | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/pages` | `page.js:23` | Public (`crud.getAll`) | Query: `page`, `limit`, `search`, `isActive`, arbitrary safe filters | None | `{ success: true, data: Page[], total, page, pages }` | `500` |
| `GET /api/pages/:id` | `page.js:24` | Public (`crud.getOne`) | Param: `id` | None | `{ success: true, data: Page }` | `404`, `500` |
| `POST /api/pages` | `page.js:25` | `protect`, `requirePermission('pages')`, `imageUpload.single('featuredImage')` | None | `{ pageHeading*, pageTitle*, customUrl* (auto-slug if omitted), metaTitle?, metaKeywords?, metaDescriptions?, ogTitle?, ogDescription?, ogImage?, canonicalUrl?, noIndex?, pageBody?, menu?, link?, featuredImage?: File, isActive?, isPublish? }` | `201`: `{ success: true, data: Page }` | `400`, `401`, `403` |
| `PUT /api/pages/:id` | `page.js:70` | `protect`, `requirePermission('pages')`, `imageUpload.single('featuredImage')` | Param: `id` | Same as `POST` (all optional) | `{ success: true, data: Page }` | `400`, `401`, `403`, `404` |
| `PATCH /api/pages/:id/toggle` | `page.js:99` | `protect`, `requirePermission('pages')`, `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: Page }` | `401`, `403`, `404`, `500` |
| `DELETE /api/pages/:id` | `page.js:100` | `protect`, `requirePermission('pages')`, `crud.remove` | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 6. News Management
- **Mount:** `/api/news` (`backend/server.js:58`)
- **Route File:** `backend/routes/news.js`
- **Router Middleware:** `protect`, `requirePermission('news')` (`news.js:18`)
- **Controller:** `crudFactory(News, { searchFields: ['title', 'category', 'tags'] })` + inline `POST`, `PUT`, `PATCH /feature`
- **Database Model:** `News` (`backend/models/models.js:430-447`), `RecentActivity`

| Endpoint | Line | Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/news` | `news.js:19` | `crud.getAll` | Query: `page`, `limit`, `search`, `isActive`, filters | None | `{ success: true, data: News[], total, page, pages }` | `401`, `403`, `500` |
| `GET /api/news/:id` | `news.js:20` | `crud.getOne` | Param: `id` | None | `{ success: true, data: News }` | `401`, `403`, `404`, `500` |
| `POST /api/news` | `news.js:21` | `imageUpload.single('image')` | None | `{ title*, slug* (auto-generated), content?, excerpt?, image?: File, category?, tags? (CSV or array), publishedAt?, isActive? / published?, isFeatured?, metaTitle?, metaDescription?, metaKeywords?, ogImage?, canonicalUrl?, noIndex? }` | `201`: `{ success: true, data: News }` | `400`, `401`, `403` |
| `PUT /api/news/:id` | `news.js:37` | `imageUpload.single('image')` | Param: `id` | Same as `POST` | `{ success: true, data: News }` | `400`, `401`, `403`, `404` |
| `PATCH /api/news/:id/toggle` | `news.js:53` | `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: News }` | `401`, `403`, `404`, `500` |
| `PATCH /api/news/:id/feature` | `news.js:54` | Inline handler | Param: `id` | None (toggles `isFeatured`) | `{ success: true, data: News }` | `401`, `403`, `404`, `500` |
| `DELETE /api/news/:id` | `news.js:67` | `crud.remove` | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 7. Slider Management
- **Mount:** `/api/sliders` (`backend/server.js:57`)
- **Route File:** `backend/routes/slider.js`
- **Database Model:** `Slider` (`backend/models/models.js:370-427`), `RecentActivity`

| Endpoint | Line | Auth / Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/sliders` | `slider.js:60` | Public (`crud.getAll`) | Query: `page`, `limit`, `search`, `isActive`, filters | None | `{ success: true, data: Slider[], total, page, pages }` | `500` |
| `GET /api/sliders/:id` | `slider.js:61` | Public (`crud.getOne`) | Param: `id` | None | `{ success: true, data: Slider }` | `404`, `500` |
| `POST /api/sliders` | `slider.js:64` | `protect`, `requirePermission('sliders')`, `imageUpload.single('image')` | None | `{ image* (File), name?, title?, link?, description?, order?, sequence?, isActive?, isPublish? }` | `201`: `{ success: true, data: Slider }` | `400` missing image / validation, `401`, `403` |
| `PUT /api/sliders/:id` | `slider.js:110` | `protect`, `requirePermission('sliders')`, `imageUpload.single('image')` | Param: `id` | Same as `POST` (image optional) | `{ success: true, data: Slider }` | `400`, `401`, `403`, `404` |
| `POST /api/sliders/reorder` | `slider.js:163` | `protect`, `requirePermission('sliders')` | None | Array of `{ id, order?, sequence? }` | `{ success: true, message: "Order updated" }` | `400` non-array, `401`, `403`, `500` |
| `PATCH /api/sliders/:id/toggle` | `slider.js:200` | `protect`, `requirePermission('sliders')`, `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: Slider }` | `401`, `403`, `404`, `500` |
| `DELETE /api/sliders/:id` | `slider.js:202` | `protect`, `requirePermission('sliders')` | Param: `id` | None (also deletes Cloudinary asset) | `{ success: true, message: "Slider deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 8. Image Gallery
- **Mount:** `/api/image-gallery` (`backend/server.js:46`)
- **Route File:** `backend/routes/imageGallery.js`
- **Router Middleware:** `protect`, `requirePermission('media')` (`imageGallery.js:16`)
- **Database Model:** `ImageGallery` (`backend/models/models.js:237-245`), `RecentActivity`

| Endpoint | Line | Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/image-gallery` | `imageGallery.js:18` | `crud.getAll` | Query: `page`, `limit`, `search`, `isActive`, filters | None | `{ success: true, data: ImageGallery[], total, page, pages }` | `401`, `403`, `500` |
| `GET /api/image-gallery/:id` | `imageGallery.js:19` | `crud.getOne` | Param: `id` | None | `{ success: true, data: ImageGallery }` | `401`, `403`, `404`, `500` |
| `POST /api/image-gallery` | `imageGallery.js:22` | `imageUpload.single('image')` | None | `{ title*, image* (File), category?, caption?, isActive?, isPublish?, order? }` | `201`: `{ success: true, data: ImageGallery }` | `400`, `401`, `403` |
| `POST /api/image-gallery/bulk` | `imageGallery.js:42` | `imageUpload.array('images', 20)` | None | `{ images* (File[]), category? }` | `201`: `{ success: true, data: ImageGallery[] }` | `400`, `401`, `403` |
| `PUT /api/image-gallery/:id` | `imageGallery.js:67` | `imageUpload.single('image')` | Param: `id` | Same as `POST` (optional) | `{ success: true, data: ImageGallery }` | `400`, `401`, `403`, `404` |
| `PATCH /api/image-gallery/:id/toggle` | `imageGallery.js:88` | `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: ImageGallery }` | `401`, `403`, `404`, `500` |
| `DELETE /api/image-gallery/:id` | `imageGallery.js:89` | `crud.remove` | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 9. Video Gallery
- **Mount:** `/api/video-gallery` (`backend/server.js:51`)
- **Route File:** `backend/routes/videoGallery.js`
- **Router Middleware:** `protect`, `requirePermission('media')` (`videoGallery.js:16`)
- **Database Model:** `VideoGallery` (`backend/models/models.js:248-258`), `RecentActivity`

| Endpoint | Line | Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/video-gallery` | `videoGallery.js:17` | `vgCrud.getAll` | Query: `page`, `limit`, `search`, `isActive`, filters | None | `{ success: true, data: VideoGallery[], total, page, pages }` | `401`, `403`, `500` |
| `GET /api/video-gallery/:id` | `videoGallery.js:18` | `vgCrud.getOne` | Param: `id` | None | `{ success: true, data: VideoGallery }` | `401`, `403`, `404`, `500` |
| `POST /api/video-gallery` | `videoGallery.js:19` | `imageUpload.single('thumbnail')` | None | `{ title*, videoUrl*, thumbnail?: File, category?, description?, date?, isActive?, isPublish?, order? }` | `201`: `{ success: true, data: VideoGallery }` | `400`, `401`, `403` |
| `PUT /api/video-gallery/:id` | `videoGallery.js:37` | `imageUpload.single('thumbnail')` | Param: `id` | Same as `POST` | `{ success: true, data: VideoGallery }` | `400`, `401`, `403`, `404` |
| `PATCH /api/video-gallery/:id/toggle` | `videoGallery.js:56` | `vgCrud.toggleStatus` | Param: `id` | None | `{ success: true, data: VideoGallery }` | `401`, `403`, `404`, `500` |
| `DELETE /api/video-gallery/:id` | `videoGallery.js:57` | `vgCrud.remove` | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 10. Facebook Gallery
- **Mount:** `/api/fb-gallery` (`backend/server.js:52`)
- **Route File:** `backend/routes/fbGallery.js`
- **Router Middleware:** `protect`, `requirePermission('media')` (`fbGallery.js:10`)
- **Controller:** Pure `crudFactory(FbGallery)` (`fbGallery.js:7`)
- **Database Model:** `FbGallery` (`backend/models/models.js:261-267`), `RecentActivity`

| Endpoint | Line | Controller | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/fb-gallery` | `fbGallery.js:11` | `crud.getAll` | Query: `page`, `limit`, `search`, `isActive`, filters | None | `{ success: true, data: FbGallery[], total, page, pages }` | `401`, `403`, `500` |
| `GET /api/fb-gallery/:id` | `fbGallery.js:12` | `crud.getOne` | Param: `id` | None | `{ success: true, data: FbGallery }` | `401`, `403`, `404`, `500` |
| `POST /api/fb-gallery` | `fbGallery.js:13` | `crud.create` | None | `{ title*, fbUrl*, embedCode?, isActive?, order? }` | `201`: `{ success: true, data: FbGallery }` | `400`, `401`, `403` |
| `PUT /api/fb-gallery/:id` | `fbGallery.js:14` | `crud.update` | Param: `id` | Same as `POST` | `{ success: true, data: FbGallery }` | `400`, `401`, `403`, `404` |
| `PATCH /api/fb-gallery/:id/toggle` | `fbGallery.js:15` | `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: FbGallery }` | `401`, `403`, `404`, `500` |
| `DELETE /api/fb-gallery/:id` | `fbGallery.js:16` | `crud.remove` | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 11. Popup Management
- **Mount:** `/api/popups` (`backend/server.js:53`)
- **Route File:** `backend/routes/popUp.js`
- **Router Middleware:** `protect`, `requirePermission('popup')` (`popUp.js:24`)
- **Database Model:** `Popup` (`backend/models/models.js:270-285`), `RecentActivity`

| Endpoint | Line | Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/popups` | `popUp.js:25` | `crud.getAll` | Query: `page`, `limit`, `search`, `isActive`, filters | None | `{ success: true, data: Popup[], total, page, pages }` | `401`, `403`, `500` |
| `GET /api/popups/:id` | `popUp.js:26` | `crud.getOne` | Param: `id` | None | `{ success: true, data: Popup }` | `401`, `403`, `404`, `500` |
| `POST /api/popups` | `popUp.js:27` | `imageUpload.single('image')` | None | `{ title*/name*, content?/description?, image?: File, linkUrl?/webUrl?, sequence?, startDate?, endDate?, isActive?, isPublish?, showOnce?, position? }` | `201`: `{ success: true, data: Popup }` | `400`, `401`, `403` |
| `PUT /api/popups/:id` | `popUp.js:45` | `imageUpload.single('image')` | Param: `id` | Same as `POST` | `{ success: true, data: Popup }` | `400`, `401`, `403`, `404` |
| `PATCH /api/popups/:id/toggle` | `popUp.js:64` | `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: Popup }` | `401`, `403`, `404`, `500` |
| `DELETE /api/popups/:id` | `popUp.js:65` | `crud.remove` | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 12. Attachments / Media Library
- **Mounts:** `/api/attachments` (`backend/server.js:54`) and `/api/media` (`backend/server.js:55`) — *both mount the same router*
- **Route File:** `backend/routes/attachement.js`
- **Router Middleware:** `protect`, `requirePermission('media')` (`attachement.js:39`)
- **Database Models:** `Attachment` (`backend/models/models.js:288-304`), `ImageGallery`, `Slider`, `RecentActivity`

| Endpoint (both `/api/media` & `/api/attachments`) | Line | Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/media` | `attachement.js:69` | Inline | Query: `page`, `limit` (max 100), `search`, `resourceType`, `category`, `folder`, `isActive` | None | `{ success: true, data: Attachment[], total, page, pages, summary: { all, image, video, raw, folders } }` | `401`, `403`, `500` |
| `GET /api/media/cms-assets` | `attachement.js:135` | Inline | None | None | `{ success: true, data: NormalizedGalleryAndSliderAsset[] }` | `401`, `403`, `500` |
| `GET /api/media/:id` | `attachement.js:173` | `crud.getOne` | Param: `id` | None | `{ success: true, data: Attachment }` | `401`, `403`, `404`, `500` |
| `POST /api/media` | `attachement.js:176` | `fileUpload.single('file')` (20 MB) | None | `{ file* (File), title?, folder?, category?, altText?, tags? (CSV or array), isActive? }` | `201`: `{ success: true, data: Attachment }` | `400`, `401`, `403` |
| `POST /api/media/bulk` | `attachement.js:227` | `fileUpload.array('files', 20)` | None | `{ files* (File[]), folder?, category?, tags? }` | `201`: `{ success: true, data: Attachment[] }` | `400`, `401`, `403` |
| `PUT /api/media/:id` | `attachement.js:279` | `fileUpload.single('file')` | Param: `id` | `{ file?, title?, category?, folder?, altText?, tags?, isActive? }` | `{ success: true, data: Attachment }` | `400`, `401`, `403`, `404` |
| `PATCH /api/media/:id/toggle` | `attachement.js:339` | `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: Attachment }` | `401`, `403`, `404`, `500` |
| `DELETE /api/media/:id` | `attachement.js:342` | Inline (deletes Cloudinary + DB) | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 13. Recent Activity / Activity Logs
- **Mount:** `/api/recent-activity` (`backend/server.js:56`)
- **Route File:** `backend/routes/recentActivity.js`
- **Router Middleware:** `protect`, `requirePermission('activity_logs')` (`recentActivity.js:42`)
- **Database Model:** `RecentActivity` (`backend/models/models.js:307-323`)

| Endpoint | Line | Extra Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/recent-activity` | `recentActivity.js:45` | None | Query: `page`, `limit` (max 100), `search`, `module`, `action`, `adminId`, `category`, `startDate`, `endDate`, `isActive` | None | `{ success: true, data: RecentActivity[], total, page, pages, filters: { modules, actions } }` | `401`, `403`, `500` |
| `GET /api/recent-activity/:id` | `recentActivity.js:118` | `crud.getOne` | Param: `id` | None | `{ success: true, data: RecentActivity }` | `401`, `403`, `404`, `500` |
| `POST /api/recent-activity` | `recentActivity.js:120` | `imageUpload.single('image')` | None | `{ title*, description?, module?, action?, category?, image?: File, date?, isActive? }` | `201`: `{ success: true, data: RecentActivity }` | `400`, `401`, `403` |
| `PUT /api/recent-activity/:id` | `recentActivity.js:139` | `imageUpload.single('image')` | Param: `id` | Any `RecentActivity` fields | `{ success: true, data: RecentActivity }` | `400`, `401`, `403`, `404` |
| `PATCH /api/recent-activity/:id/toggle` | `recentActivity.js:153` | `crud.toggleStatus` | Param: `id` | None | `{ success: true, data: RecentActivity }` | `401`, `403`, `404`, `500` |
| `DELETE /api/recent-activity/:id` | `recentActivity.js:154` | `restrictTo('superadmin', 'admin')`, `crud.remove` | Param: `id` | None | `{ success: true, message: "Deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 14. SEO Management *(Discovered Module)*
- **Mount:** `/api/seo` (`backend/server.js:60`)
- **Route File:** `backend/routes/seo.js`
- **Router Middleware:** `protect`, `requirePermission('seo')` (`seo.js:6`)
- **Database Models:** `WebsiteSettings`, `Page`, `News`, `RecentActivity`

| Endpoint | Line | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|
| `GET /api/seo/overview` | `seo.js:52` | None | None | `{ success: true, data: { globalSeo, siteName, pages (with seoAudit), news (with seoAudit), stats } }` | `401`, `403`, `500` |
| `PUT /api/seo/global` | `seo.js:115` | None | `{ defaultMetaTitle?, titleSeparator?, defaultMetaDescription?, defaultMetaKeywords?, defaultOgImage?, canonicalBaseUrl?, robotsTxt?, googleSiteVerification? }` | `{ success: true, data: WebsiteSettings.seo }` | `400`, `401`, `403` |
| `PUT /api/seo/page/:id` | `seo.js:153` | Param: `id` | `{ metaTitle?, metaDescriptions?, metaKeywords?, customUrl?, ogTitle?, ogDescription?, ogImage?, canonicalUrl?, noIndex? }` | `{ success: true, data: Page }` | `400`, `401`, `403`, `404` |
| `PUT /api/seo/news/:id` | `seo.js:192` | Param: `id` | `{ metaTitle?, metaDescription?, metaKeywords?, slug?, ogImage?, canonicalUrl?, noIndex? }` | `{ success: true, data: News }` | `400`, `401`, `403`, `404` |
| `GET /api/seo/sitemap-preview` | `seo.js:229` | None | None | `{ success: true, data: Array<{ loc, type, lastmod }> }` | `401`, `403`, `500` |

---

### 15. Contact Management *(Discovered Module)*
- **Mount:** `/api/contacts` (`backend/server.js:61`)
- **Route File:** `backend/routes/contacts.js`
- **Database Models:** `Contact` (`backend/models/models.js:450-472`), `WebsiteSettings`, `RecentActivity`

| Endpoint | Line | Auth / Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `POST /api/contacts` | `contacts.js:15` | Public | None | `{ name*, email*, message*, phone?, subject?, source?, priority? }` | `201`: `{ success: true, data: Contact, emailNotified, emailNotice }` | `400` |
| `GET /api/contacts` | `contacts.js:84` | `protect`, `requirePermission('contacts')` | Query: `page`, `limit` (max 100), `search`, `status`, `priority`, `startDate`, `endDate` | None | `{ success: true, data: Contact[], total, page, pages, counts }` | `401`, `403`, `500` |
| `GET /api/contacts/:id` | `contacts.js:158` | `protect`, `requirePermission('contacts')` | Param: `id` | None | `{ success: true, data: Contact }` | `401`, `403`, `404`, `500` |
| `PATCH /api/contacts/:id/status` | `contacts.js:173` | `protect`, `requirePermission('contacts')` | Param: `id` | `{ status?, priority?, notes? }` | `{ success: true, data: Contact }` | `400`, `401`, `403`, `404` |
| `POST /api/contacts/:id/reply` | `contacts.js:207` | `protect`, `requirePermission('contacts')` | Param: `id` | `{ replyMessage*, subject? }` | `{ success: true, data: Contact, emailSent, emailNotice }` | `400`, `401`, `403`, `404` |
| `DELETE /api/contacts/:id` | `contacts.js:263` | `protect`, `requirePermission('contacts')` | Param: `id` | None | `{ success: true, message: "Inquiry deleted successfully" }` | `401`, `403`, `404`, `500` |

---

### 16. Website Settings
- **Mount:** `/api/settings` (`backend/server.js:62`)
- **Route File:** `backend/routes/settings.js`
- **Database Model:** `WebsiteSettings` (`backend/models/models.js:475-518`), `RecentActivity`

| Endpoint | Line | Auth / Middleware | Params / Query | Body | Response | Errors |
|---|---|---|---|---|---|---|
| `GET /api/settings/public` | `settings.js:17` | Public | None | None | `{ success: true, data: { siteName, tagline, logoUrl, faviconUrl, contactEmail, supportEmail, phone, alternatePhone, address, googleMapsUrl, socialLinks, footerText, copyrightText, maintenanceMode, maintenanceMessage, seo } }` | `500` |
| `GET /api/settings` | `settings.js:50` | `protect`, `requirePermission('settings')` | None | None | `{ success: true, data: WebsiteSettings }` | `401`, `403`, `500` |
| `PUT /api/settings` | `settings.js:61` | `protect`, `requirePermission('settings')` | None | `{ siteName?, tagline?, logoUrl?, faviconUrl?, contactEmail?, supportEmail?, phone?, alternatePhone?, address?, googleMapsUrl?, footerText?, copyrightText?, maintenanceMode?, maintenanceMessage?, headerScripts?, footerScripts?, analyticsId?, socialLinks?, seo? }` | `{ success: true, data: WebsiteSettings }` | `400`, `401`, `403` |
| `POST /api/settings/upload-asset` | `settings.js:123` | `protect`, `requirePermission('settings')`, `imageUpload.single('file')` | None | `{ field: 'logo'|'favicon'|'defaultOgImage', file*: File }` | `{ success: true, data: WebsiteSettings, url }` | `400`, `401`, `403` |

---

### 17. System / Health Check
- **Route File:** `backend/server.js:68-76`

- **`GET /api/health`**
  - **Auth / Roles:** Public
  - **Response (`200` if DB connected, `503` if disconnected):** `{ status: 'OK'|'DEGRADED', database: 'connected'|'disconnected', uptime: number, timestamp: ISOString }`

---

## API Summary

- **Total Backend API Endpoints:** **98** unique endpoints *(106 mounted route paths including the `/api/attachments` alias of `/api/media`)*
- **Total GET Endpoints:** **34**
- **Total POST Endpoints:** **22**
- **Total PUT Endpoints:** **18**
- **Total PATCH Endpoints:** **12**
- **Total DELETE Endpoints:** **12**
- **Total Modules:** **18** logical modules (16 mounted Express route files—one mounted twice—plus Profile Management inside `authRoutes.js` and System Health in `server.js`)
- **Public APIs:** **14** unconditionally public endpoints + **1** conditional bootstrap endpoint (`POST /api/auth/register` when `Admin.countDocuments() === 0`)
- **Protected APIs:** **83** strictly protected endpoints + **1** conditional (`POST /api/auth/register` post-bootstrap requires `superadmin`)
- **Incomplete / Runtime-Blocked APIs:**
  - `POST /api/auth/forgot-password` — fails with `503` because `nodemailer` is missing from `backend/package.json`.
  - `POST /api/contacts` & `POST /api/contacts/:id/reply` — DB save works, but email delivery is unavailable without `nodemailer` in `backend/package.json`.
  - `POST /api/menu` — returns HTTP `200` instead of `400` on invalid boolean status fields (`menu.js:102-114`).
  - Unmounted dead code: `backend/controllers/authController.js` & `backend/models/admin.js` (incomplete ESM files, not mounted).
- **APIs Not Integrated Into Frontend (26 unique endpoints):**
  - `POST /api/auth/reset-password` (body-only variant)
  - `GET /api/dashboard/recent` (exported in `api.js` as `getDashboardRecent`, never called)
  - `GET /api/menu/flat`, `GET /api/menu/:id`
  - `PATCH /api/pages/:id/toggle` (frontend uses `PUT /api/pages/:id`)
  - `PATCH /api/news/:id/toggle`, `PATCH /api/news/:id/feature`
  - `POST /api/sliders/reorder`, `PATCH /api/sliders/:id/toggle` (frontend uses `PUT /api/sliders/:id`)
  - `PATCH /api/image-gallery/:id/toggle` (frontend uses `PUT /api/image-gallery/:id`)
  - `PATCH /api/video-gallery/:id/toggle` (frontend uses `PUT /api/video-gallery/:id`)
  - All 6 Facebook Gallery endpoints: `GET /api/fb-gallery`, `GET /api/fb-gallery/:id`, `POST /api/fb-gallery`, `PUT /api/fb-gallery/:id`, `PATCH /api/fb-gallery/:id/toggle`, `DELETE /api/fb-gallery/:id`
  - `PATCH /api/popups/:id/toggle` (frontend uses `PUT /api/popups/:id`)
  - `GET /api/media/:id` (plus all 8 `/api/attachments/*` alias paths)
  - `GET /api/recent-activity/:id`, `POST /api/recent-activity`, `PUT /api/recent-activity/:id`, `PATCH /api/recent-activity/:id/toggle`
  - `GET /api/contacts/:id`
  - `GET /api/settings/public`
  - `GET /api/health`
- **Frontend API Calls Without Backend Implementation:**
  - **0** broken HTTP URLs (all called endpoints match backend routes), **however**:
    - `Dashboard/menu/page.js` renders an `Attachment` file input that is never sent (and `/api/menu` has no upload handler).
    - `LoginForm.jsx` renders a "Continue with Google" button (`@react-oauth/google` is in `package.json`), with no Google OAuth backend route.
- **Security Issues Found:** See [API_SECURITY_AUDIT.md](./API_SECURITY_AUDIT.md) (15 findings across Critical/High/Medium/Low, including unauthenticated `GET` access to draft/unpublished `Pages`, `Sliders`, and `Menu`; unescaped RegExp ReDoS in 4 routes; missing superadmin guard on `PATCH /api/admins/:id/toggle`; mass-assignment of `req.body`; stored XSS/script injection; SVG upload XSS vector; HTML injection in contact reply emails; and missing `helmet`/rate-limit on password reset & public contacts).

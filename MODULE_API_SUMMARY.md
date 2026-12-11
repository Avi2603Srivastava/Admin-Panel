# Module-Wise API Summary

**Project:** Sunbeam CMS / Admin Panel  
**Audit Date:** 2026-12-09  
**Source Entry Point:** `backend/server.js`

---

## 1. Module Overview Table

| # | Module | Base Path | Route File | Model(s) | GET | POST | PUT | PATCH | DELETE | Total | Auth / RBAC | Frontend Connected |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Authentication | `/api/auth` | `backend/routes/authRoutes.js` | `Admin`, `RecentActivity` | 0 | 5 | 1 | 0 | 0 | **6** | Public (`login`, `forgot-password`, `reset-password`), Conditional (`register`), Protected (`change-password`) | 5 / 6 *(body-only `/reset-password` unused)* |
| 2 | Profile Management | `/api/auth` | `backend/routes/authRoutes.js` | `Admin`, `RecentActivity` | 1 | 0 | 1 | 0 | 0 | **2** | `protect` (`/me`, `/profile`) | 2 / 2 |
| 3 | User / Admin Management | `/api/admins` | `backend/routes/admins.js` | `Admin`, `RecentActivity` | 2 | 1 | 2 | 1 | 1 | **7** | `protect` + `requirePermission('admins')` | 7 / 7 |
| 4 | Dashboard | `/api/dashboard` | `backend/routes/dashboard.js` | 12 CMS/Admin models | 2 | 0 | 0 | 0 | 0 | **2** | `protect` + `requirePermission('dashboard')` | 1 / 2 *(`/recent` unused)* |
| 5 | Menu Management | `/api/menu` | `backend/routes/menu.js` | `Menu`, `RecentActivity` | 3 | 1 | 1 | 0 | 1 | **6** | GETs Public; Writes `protect` + `requirePermission('menu')` | 4 / 6 *(`/flat`, `/:id` unused)* |
| 6 | Pages Management | `/api/pages` | `backend/routes/page.js` | `Page`, `RecentActivity` | 2 | 1 | 1 | 1 | 1 | **6** | GETs Public; Writes `protect` + `requirePermission('pages')` | 5 / 6 *(`PATCH /:id/toggle` unused)* |
| 7 | News Management | `/api/news` | `backend/routes/news.js` | `News`, `RecentActivity` | 2 | 1 | 1 | 2 | 1 | **7** | `protect` + `requirePermission('news')` | 5 / 7 *(`PATCH` toggles unused)* |
| 8 | Slider Management | `/api/sliders` | `backend/routes/slider.js` | `Slider`, `RecentActivity` | 2 | 2 | 1 | 1 | 1 | **7** | GETs Public; Writes `protect` + `requirePermission('sliders')` | 5 / 7 *(`/reorder`, `PATCH /:id/toggle` unused)* |
| 9 | Image Gallery | `/api/image-gallery` | `backend/routes/imageGallery.js` | `ImageGallery`, `RecentActivity` | 2 | 2 | 1 | 1 | 1 | **7** | `protect` + `requirePermission('media')` | 6 / 7 *(`PATCH /:id/toggle` unused)* |
| 10 | Video Gallery | `/api/video-gallery` | `backend/routes/videoGallery.js` | `VideoGallery`, `RecentActivity` | 2 | 1 | 1 | 1 | 1 | **6** | `protect` + `requirePermission('media')` | 5 / 6 *(`PATCH /:id/toggle` unused)* |
| 11 | Facebook Gallery | `/api/fb-gallery` | `backend/routes/fbGallery.js` | `FbGallery`, `RecentActivity` | 2 | 1 | 1 | 1 | 1 | **6** | `protect` + `requirePermission('media')` | **0 / 6** *(no UI)* |
| 12 | Popup Management | `/api/popups` | `backend/routes/popUp.js` | `Popup`, `RecentActivity` | 2 | 1 | 1 | 1 | 1 | **6** | `protect` + `requirePermission('popup')` | 5 / 6 *(`PATCH /:id/toggle` unused)* |
| 13 | Attachments / Media Library | `/api/media` *(alias `/api/attachments`)* | `backend/routes/attachement.js` | `Attachment`, `ImageGallery`, `Slider`, `RecentActivity` | 3 | 2 | 1 | 1 | 1 | **8** | `protect` + `requirePermission('media')` | 7 / 8 *(`GET /:id` & `/api/attachments/*` alias unused)* |
| 14 | Recent Activity / Logs | `/api/recent-activity` | `backend/routes/recentActivity.js` | `RecentActivity` | 2 | 1 | 1 | 1 | 1 | **6** | `protect` + `requirePermission('activity_logs')` (+ `superadmin`/`admin` for DELETE) | 2 / 6 *(only `GET /` & `DELETE /:id`)* |
| 15 | SEO Management *(Discovered)* | `/api/seo` | `backend/routes/seo.js` | `WebsiteSettings`, `Page`, `News`, `RecentActivity` | 2 | 0 | 3 | 0 | 0 | **5** | `protect` + `requirePermission('seo')` | 5 / 5 |
| 16 | Contact Management *(Discovered)* | `/api/contacts` | `backend/routes/contacts.js` | `Contact`, `WebsiteSettings`, `RecentActivity` | 2 | 2 | 0 | 1 | 1 | **6** | `POST /` Public; others `protect` + `requirePermission('contacts')` | 5 / 6 *(`GET /:id` unused)* |
| 17 | Website Settings | `/api/settings` | `backend/routes/settings.js` | `WebsiteSettings`, `RecentActivity` | 2 | 1 | 1 | 0 | 0 | **4** | `GET /public` Public; others `protect` + `requirePermission('settings')` | 3 / 4 *(`/public` unused)* |
| 18 | System / Health Check *(Discovered)* | `/api/health` | `backend/server.js` | None (`mongoose.connection`) | 1 | 0 | 0 | 0 | 0 | **1** | Public | 0 / 1 |
| **TOTAL** | **18 Modules** | — | **16 route files + `server.js`** | **13 Mongoose models** | **34** | **22** | **18** | **12** | **12** | **98** | **14 Public / 1 Conditional / 83 Protected** | **72 / 98 Connected** |

---

## 2. Architecture & Shared Patterns

### 2.1 Shared CRUD Factory (`backend/controllers/crudFactory.js`)
Provides standard `getAll`, `getOne`, `create`, `update`, `remove`, and `toggleStatus` handlers reused across:
- `page.js` (`getAll`, `getOne`, `toggleStatus`, `remove`)
- `news.js` (`getAll`, `getOne`, `toggleStatus`, `remove`)
- `slider.js` (`getAll`, `getOne`, `toggleStatus`)
- `imageGallery.js` (`getAll`, `getOne`, `toggleStatus`, `remove`)
- `videoGallery.js` (`getAll`, `getOne`, `toggleStatus`, `remove`)
- `fbGallery.js` (all 6 handlers)
- `popUp.js` (`getAll`, `getOne`, `toggleStatus`, `remove`)
- `attachement.js` (`getOne`, `toggleStatus`)
- `recentActivity.js` (`getOne`, `toggleStatus`, `remove`)

### 2.2 RBAC Permission Keys (`backend/utils/rbac.js`)
`ALL_PERMISSION_KEYS`: `dashboard`, `news`, `pages`, `menu`, `sliders`, `media`, `popup`, `seo`, `contacts`, `settings`, `admins`, `activity_logs`.
- **`superadmin`:** All 12 permissions unconditionally.
- **`admin`:** All except `admins` by default.
- **`editor`:** `dashboard`, `news`, `pages`, `menu`, `sliders`, `media`, `popup`, `seo`, `contacts`.
- **`viewer`:** Read-only (`GET` only enforced in `requirePermission`) on `dashboard`, `news`, `pages`, `media`, `seo`, `contacts`, `activity_logs`.

### 2.3 Media Storage (`backend/middleware/upload.js` + `backend/utils/cloudinaryUpload.js`)
- Uses `multer.memoryStorage()` and streams directly to Cloudinary (`uploadToCloudinary` / `deleteFromCloudinary`).
- `imageUpload`: 5 MB limit (`jpeg`, `png`, `gif`, `webp`, `svg+xml`).
- `fileUpload`: 20 MB limit (images, videos, PDF, Office docs, TXT/CSV, ZIP).

### 2.4 Unused / Dead Code Inventory
- `backend/controllers/authController.js` (ESM `import jwt`, references undefined `User` & `bcrypt`, never imported in `server.js`).
- `backend/models/admin.js` (ESM `User` schema, never imported in `server.js`).
- `frontend/my-app/app/components/GenericList.js`, `GenericForm.js`, `GenericEditPage.js` (0-byte empty files).

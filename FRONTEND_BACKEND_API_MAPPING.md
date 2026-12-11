# Frontend-to-Backend API Mapping

**Frontend Framework:** Next.js `16.2.9` (App Router, React `19.2.4`)  
**Root Directory:** `frontend/my-app`  
**Audit Date:** 2026-12-09

---

## 1. API Client & Configuration Analysis

### 1.1 Base URL & HTTP Client
- **HTTP Library:** Native browser `fetch` API (`axios` is **not** installed or used anywhere in `frontend/my-app/package.json`).
- **Environment Variable:** `NEXT_PUBLIC_API_URL` (`frontend/my-app/.env.example`, defaults to `http://localhost:5000`).
- **Centralized API Service:** `frontend/my-app/app/lib/api.js`
  - Computes `BASE` (`api.js:4-5`) normalizing optional `/api` suffix (`http://localhost:5000/api`) and exports `API_ORIGIN`.
  - Sets `cache: 'no-store'`.
  - Automatically sets `'Content-Type': 'application/json'` unless `options.body instanceof FormData`.
  - Attaches `Authorization: Bearer ${token}` from `localStorage.getItem('token')` (`api.js:10-23`).
  - Throws `Error(data.message || 'Request failed: ...')` with `err.status = res.status` when `!res.ok || data.success === false`.
- **Inconsistency — Local `apiReq` / Direct `fetch` Duplication:**
  - The following modules **bypass** `app/lib/api.js` and define their own inline `API` constant, `getToken()`, and `apiReq()` / `fetch` wrappers:
    - Auth forms: `LoginForm.jsx`, `SignupForm.jsx`, `ForgotPassword.jsx`, `ResetPassword.jsx`
    - `Dashboard/menu/page.js`
    - `Dashboard/pages/page.js` & `Dashboard/pages/PageForm.js` *(even though `api.js` exports unused `getPages`, `getPageById`, `createPage`, `updatePage`, `deletePage`!)*
    - `Dashboard/sliders/page.js` & `Dashboard/sliders/slider-form.js`
    - `Dashboard/image-gallery/page.js` & `Dashboard/image-gallery/imageGallery-form.js`
    - `Dashboard/video-gallery/page.js` & `Dashboard/video-gallery/videoGallery-form.js`
    - `Dashboard/popup/page.js` & `Dashboard/popup/PopupForm.js`

### 1.2 Authorization Token, Loading & Error Handling
- **Session Guard:** `DashboardProvider` (`app/components/DashboardContext.js`) checks `localStorage.getItem('token')` on mount; if missing or if `GET /api/auth/me` returns `401`, removes `token` and redirects to `/login`.
- **Loading States:** Handled per page via skeleton loaders or `"Loading..."` placeholders.
- **Error Handling:** Handled via inline alert banners (`role="alert"`) with Retry buttons (e.g., `Dashboard/page.js`, `menu/page.js`, `pages/page.js`, `sliders/page.js`, `image-gallery/page.js`, `video-gallery/page.js`, `popup/page.js`, `activity-logs/page.js`, `contacts/page.js`, `admins/page.js`) and toast notifications (`app/lib/useToast.js` or local `useToast` / `toast` state).

---

## 2. Page-by-Page Frontend-to-Backend Mapping

| Frontend Page / Component | File Path | Method | Backend Endpoint Called | Service / Helper Used | Purpose |
|---|---|---|---|---|---|
| Root Redirect | `app/page.tsx` | — | None | `redirect("/login")` | Redirects `/` to `/login` |
| Login Page | `app/login/page.jsx` → `app/components/auth/LoginForm.jsx` | `POST` | `/api/auth/login` | Direct `fetch` (`LoginForm.jsx:92`) | Admin login, stores `token` in `localStorage` |
| Signup Page | `app/signup/page.jsx` → `app/components/auth/SignupForm.jsx` | `POST` | `/api/auth/register` | Direct `fetch` (`SignupForm.jsx:114`) | Bootstrap or superadmin registration |
| Forgot Password | `app/forgotPassword/page.jsx` → `app/components/auth/ForgotPassword.jsx` | `POST` | `/api/auth/forgot-password` | Direct `fetch` (`ForgotPassword.jsx:37`) | Request password reset email |
| Reset Password | `app/resetPassword/page.jsx` → `app/components/auth/ResetPassword.jsx` | `POST` | `/api/auth/reset-password/:token` | Direct `fetch` (`ResetPassword.jsx:60`) | Submit new password using token |
| Dashboard Shell / Auth Context | `app/Dashboard/layout.js` → `app/components/DashboardContext.js` | `GET` | `/api/auth/me` | `getAuthProfile()` (`api.js:55`) | Hydrate logged-in admin profile & permissions |
| Top Navigation Bar | `app/components/TopBar.js` | `GET` | `/api/recent-activity?limit=5&page=1` | `getRecentActivities(5, 1)` (`api.js:81`) | Load latest 5 notifications in bell popover |
| Dashboard Overview | `app/Dashboard/page.js` | `GET` | `/api/dashboard/stats` | `getDashboardStats()` (`api.js:70`) | Live database counts |
| Dashboard Overview | `app/Dashboard/page.js` | `GET` | `/api/recent-activity?limit=5&page=1` | `getRecentActivities(5, 1)` (`api.js:81`) | Latest 5 activity items (mount + window focus) |
| Menu Management | `app/Dashboard/menu/page.js` | `GET` | `/api/menu` | Local `fetchTree()` (`menu/page.js:15`) | Load nested menu tree |
| Menu Management | `app/Dashboard/menu/page.js` | `POST` | `/api/menu` | Local `createItem()` (`menu/page.js:25`) | Create menu item |
| Menu Management | `app/Dashboard/menu/page.js` | `PUT` | `/api/menu/:id` | Local `updateItem()` (`menu/page.js:37`) | Update menu item |
| Menu Management | `app/Dashboard/menu/page.js` | `DELETE` | `/api/menu/:id` | Local `deleteItem()` (`menu/page.js:49`) | Delete menu & descendants |
| Pages List | `app/Dashboard/pages/page.js` | `GET` | `/api/pages` | Local `apiReq()` (`pages/page.js:68, 80`) | List all pages |
| Pages List | `app/Dashboard/pages/page.js` | `PUT` | `/api/pages/:id` | Local `apiReq()` (`pages/page.js:119`) | Toggle `isActive` / `isPublish` |
| Pages List | `app/Dashboard/pages/page.js` | `DELETE` | `/api/pages/:id` | Local `apiReq()` (`pages/page.js:129`) | Delete page |
| Add / Edit Page | `app/Dashboard/pages/add/page.js`, `[id]/page.js` → `PageForm.js` | `GET` | `/api/menu` | Local `apiReq()` (`PageForm.js:74`) | Populate Menu dropdown |
| Edit Page | `app/Dashboard/pages/[id]/page.js` → `PageForm.js` | `GET` | `/api/pages/:id` | Local `apiReq()` (`PageForm.js:89`) | Load page details |
| Add Page | `app/Dashboard/pages/add/page.js` → `PageForm.js` | `POST` | `/api/pages` | Local `apiReq()` (`PageForm.js:135`) | Create page (`JSON` or `FormData`) |
| Edit Page | `app/Dashboard/pages/[id]/page.js` → `PageForm.js` | `PUT` | `/api/pages/:id` | Local `apiReq()` (`PageForm.js:132`) | Update page (`JSON` or `FormData`) |
| News List | `app/Dashboard/news/page.js` | `GET` | `/api/news` | `getNews()` (`api.js:91`) | List all news articles |
| News List | `app/Dashboard/news/page.js` | `DELETE` | `/api/news/:id` | `deleteNews()` (`api.js:104`) | Delete news article |
| Add News | `app/Dashboard/news/add/page.js` | `POST` | `/api/news` | `createNews()` (`api.js:98`) | Create article (JSON only; no image input) |
| Edit News | `app/Dashboard/news/[id]/page.js` | `GET` | `/api/news/:id` | `getNewsById()` (`api.js:96`) | Load article details |
| Edit News | `app/Dashboard/news/[id]/page.js` | `PUT` | `/api/news/:id` | `updateNews()` (`api.js:101`) | Update article (JSON only) |
| Sliders List | `app/Dashboard/sliders/page.js` | `GET` | `/api/sliders` | Local `apiReq()` (`sliders/page.js:68, 81`) | List sliders |
| Sliders List | `app/Dashboard/sliders/page.js` | `PUT` | `/api/sliders/:id` | Local `apiReq()` (`sliders/page.js:119`) | Toggle `isActive` / `isPublish` |
| Sliders List | `app/Dashboard/sliders/page.js` | `DELETE` | `/api/sliders/:id` | Local `apiReq()` (`sliders/page.js:129`) | Delete slider |
| Add / Edit Slider | `app/Dashboard/sliders/add/page.js`, `[id]/page.js` → `slider-form.js` | `GET`, `POST`, `PUT` | `/api/sliders/:id`, `/api/sliders` | Local `apiReq()` (`slider-form.js:63, 101, 104`) | Load/create/update slider (`FormData`) |
| Image Gallery List | `app/Dashboard/image-gallery/page.js` | `GET`, `PUT`, `DELETE` | `/api/image-gallery`, `/api/image-gallery/:id` | Local `apiReq()` (`image-gallery/page.js:60, 101, 110`) | List, toggle status, delete |
| Add / Edit Image | `image-gallery/add/page.js`, `[id]/page.js` → `imageGallery-form.js` | `GET`, `POST`, `POST /bulk`, `PUT` | `/api/image-gallery/:id`, `/api/image-gallery`, `/api/image-gallery/bulk` | Local `apiReq()` (`imageGallery-form.js:69, 94, 97, 113`) | Single & bulk (max 20) image uploads (`FormData`) |
| Video Gallery List | `app/Dashboard/video-gallery/page.js` | `GET`, `PUT`, `DELETE` | `/api/video-gallery`, `/api/video-gallery/:id` | Local `apiReq()` (`video-gallery/page.js:59, 100, 109`) | List, toggle status, delete |
| Add / Edit Video | `video-gallery/add/page.js`, `[id]/page.js` → `videoGallery-form.js` | `GET`, `POST`, `PUT` | `/api/video-gallery/:id`, `/api/video-gallery` | Local `apiReq()` (`videoGallery-form.js:64, 102, 105`) | Load/create/update video + thumbnail (`FormData`) |
| Popup List | `app/Dashboard/popup/page.js` | `GET`, `PUT`, `DELETE` | `/api/popups`, `/api/popups/:id` | Local `apiReq()` (`popup/page.js:59, 100, 109`) | List, toggle status, delete |
| Add / Edit Popup | `popup/add/page.js`, `[id]/page.js` → `PopupForm.js` | `GET`, `POST`, `PUT` | `/api/popups/:id`, `/api/popups` | Local `apiReq()` (`PopupForm.js:50, 90, 93`) | Load/create/update popup (`FormData`) |
| Media Library | `app/Dashboard/media-library/page.js` | `GET` | `/api/media` | `getMediaItems()` (`api.js:121`) | Paginated/filtered media + summary counts |
| Media Library | `app/Dashboard/media-library/page.js` | `GET` | `/api/media/cms-assets` | `getCmsMediaAssets()` (`api.js:124`) | Read-only Gallery & Slider assets tab |
| Media Library | `app/Dashboard/media-library/page.js` | `POST` | `/api/media`, `/api/media/bulk` | `uploadMediaFile()`, `uploadMediaBulk()` (`api.js:127, 130`) | Single or bulk file upload to Cloudinary |
| Media Library | `app/Dashboard/media-library/page.js` | `PUT`, `PATCH`, `DELETE` | `/api/media/:id`, `/api/media/:id/toggle` | `updateMediaItem()`, `toggleMediaItem()`, `deleteMediaItem()` (`api.js:133-143`) | Edit metadata, toggle active, delete |
| Activity Logs | `app/Dashboard/activity-logs/page.js` | `GET`, `DELETE` | `/api/recent-activity`, `/api/recent-activity/:id` | `getRecentActivities()`, `deleteActivityLog()` (`api.js:81, 87`) | Filtered audit logs & deletion |
| SEO Management | `app/Dashboard/seo/page.js` | `GET`, `PUT` | `/api/seo/overview`, `/api/seo/global`, `/api/seo/page/:id`, `/api/seo/news/:id`, `/api/seo/sitemap-preview` | `getSeoOverview()`, `updateGlobalSeo()`, `updatePageSeo()`, `updateNewsSeo()`, `getSitemapPreview()` (`api.js:146-157`) | Full SEO audit, metadata updates, sitemap preview |
| Contact Management | `app/Dashboard/contacts/page.js` | `GET`, `POST`, `PATCH`, `POST`, `DELETE` | `/api/contacts`, `/api/contacts/:id/status`, `/api/contacts/:id/reply`, `/api/contacts/:id` | `getContacts()`, `submitPublicContact()`, `updateContactStatus()`, `replyToContact()`, `deleteContact()` (`api.js:160-173`) | Filter, record, update status/notes, reply, delete |
| Settings & Profile | `app/Dashboard/settings/page.js` | `PUT` | `/api/auth/profile`, `/api/auth/change-password` | `updateAuthProfile()`, `changePassword()` (`api.js:60, 66`) | Update profile/avatar & password |
| Settings & Profile | `app/Dashboard/settings/page.js` | `GET`, `PUT`, `POST` | `/api/settings`, `/api/settings/upload-asset` | `getWebsiteSettings()`, `updateWebsiteSettings()`, `uploadWebsiteAsset()` (`api.js:176-182`) | Load/save site config; upload `logo` / `favicon` |
| Admins & RBAC | `app/Dashboard/admins/page.js` | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | `/api/admins/roles`, `/api/admins`, `/api/admins/:id`, `/api/admins/:id/toggle`, `/api/admins/:id/reset-password` | `getAdminRoles()`, `getAdmins()`, `createAdminAccount()`, `updateAdminAccount()`, `toggleAdminStatus()`, `resetAdminPassword()`, `deleteAdminAccount()` (`api.js:185-206`) | Full admin & RBAC CRUD |

---

## 3. Gaps, Mismatches, Duplicate Calls & Hardcoded Data

### 3.1 Backend APIs Not Connected to the Frontend (26 Unique Endpoints)
1. **Facebook Gallery (All 6 endpoints):** `/api/fb-gallery` (`GET`, `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id/toggle`, `DELETE /:id`) — no frontend page, sidebar link, or `api.js` function exists.
2. **Toggle `PATCH` Endpoints (5 endpoints):** `PATCH /api/pages/:id/toggle`, `PATCH /api/sliders/:id/toggle`, `PATCH /api/image-gallery/:id/toggle`, `PATCH /api/video-gallery/:id/toggle`, `PATCH /api/popups/:id/toggle` — frontend list pages use `PUT /:id` with `{ [field]: newVal }` instead.
3. **News Actions (2 endpoints):** `PATCH /api/news/:id/toggle`, `PATCH /api/news/:id/feature` — not wired in `Dashboard/news/page.js`.
4. **Slider Reorder (1 endpoint):** `POST /api/sliders/reorder` — no drag/reorder UI in `Dashboard/sliders/page.js`.
5. **Menu Helpers (2 endpoints):** `GET /api/menu/flat` (frontend flattens `/api/menu` tree in `PageForm.js`), `GET /api/menu/:id`.
6. **Dashboard Recent (1 endpoint):** `GET /api/dashboard/recent` — exported in `api.js` as `getDashboardRecent`, never called by any component.
7. **Recent Activity Writes & Single Read (4 endpoints):** `GET /api/recent-activity/:id`, `POST /api/recent-activity`, `PUT /api/recent-activity/:id`, `PATCH /api/recent-activity/:id/toggle`.
8. **Single-Item / Alias / Public / Health Endpoints (5 unique + 8 alias paths):**
   - `POST /api/auth/reset-password` (body-only token route; frontend uses `/reset-password/:token`).
   - `GET /api/media/:id` (plus all 8 `/api/attachments/*` alias routes).
   - `GET /api/contacts/:id` (frontend uses row data already fetched).
   - `GET /api/settings/public` (meant for public consumer site).
   - `GET /api/health`.

### 3.2 Frontend Features Without Matching Backend Support
- **Zero broken HTTP endpoints** (every `fetch`/`apiReq` URL corresponds to a mounted Express route).
- **Menu Attachment Input (`Dashboard/menu/page.js:144, 355-365`):** Renders a file picker (`attachment` state), which is **never appended** to the JSON request sent to `/api/menu`, and `/api/menu` has no file upload middleware.
- **Google OAuth Button (`LoginForm.jsx:493-506`):** `@react-oauth/google` is listed in `frontend/my-app/package.json`, and the UI displays a `"Continue with Google"` button that shows a static notice (`"Google Login is configured in enterprise settings..."`); no Google OAuth route exists in `backend/routes/authRoutes.js`.
- **News Image Upload & Settings OG Image Upload:** Backend `POST/PUT /api/news` accepts `imageUpload.single('image')`, and `POST /api/settings/upload-asset` accepts `field='defaultOgImage'`, neither of which is exposed in the frontend UI.

### 3.3 Unused Exports, Empty Files & Duplicate Calls
- **Unused Exports in `app/lib/api.js`:** `getDashboardRecent`, `getPages`, `getPageById`, `createPage`, `updatePage`, `deletePage` are exported in `api.js` but never imported (`Dashboard/pages/*` uses its own `apiReq`). Note also `api.js` sends JSON for `createPage`/`updatePage`, whereas `PageForm.js` uses `FormData` when an image is attached.
- **Empty Placeholder Files:** `app/components/GenericList.js`, `app/components/GenericForm.js`, `app/components/GenericEditPage.js` (0 bytes each).
- **Duplicate API Calls:**
  - `Dashboard/page.js` fetches `/api/dashboard/stats` and `/api/recent-activity?limit=5&page=1` on mount **and** re-fetches both on every browser `window` `focus` event (`Dashboard/page.js:385-388`).
  - `TopBar.js` re-fetches `/api/recent-activity?limit=5&page=1` on every notification bell click.
  - Multiple Dashboard pages duplicate the initial fetch inside both a `load*` `useCallback` and `useEffect`.

### 3.4 Hardcoded / Static Data vs Live API Integration
- **Live API Integrated:** Authentication, Profile, Dashboard stats, Menu, Pages, News, Sliders, Image Gallery, Video Gallery, Popups, Media Library, Activity Logs, SEO, Contacts, Website Settings, and Admins/RBAC all fetch/mutate live MongoDB/Cloudinary data.
- **Hardcoded / Static UI Elements:**
  - `SideBar.js` (`SIDEBAR_MODULES`, `SECONDARY_LINKS`) and `TopBar.js` (`QUICK_SEARCH_ITEMS`) use static navigation lists (filtered client-side by `admin.permissions`).
  - `Dashboard/page.js` uses static module/quick-action cards (`WEBSITE_MODULES`, `QUICK_ACTIONS`) linking to module routes.
  - `Dashboard/layout.js:83-90` loads third-party Botpress webchat scripts via hardcoded CDN URLs.
  - `LoginForm.jsx:493-506` uses a hardcoded message for the Google Login button.

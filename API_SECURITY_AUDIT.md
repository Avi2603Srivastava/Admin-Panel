# API Security Audit Report

**Project:** Sunbeam CMS / Admin Panel  
**Audit Date:** 2026-12-09  
**Scope:** Backend (`backend/server.js`, `routes/*`, `controllers/*`, `middleware/*`, `models/*`, `utils/*`) & Frontend auth/API layer (`frontend/my-app/app/*`)

---

## Executive Summary

The codebase implements solid baseline protections (`protect` JWT verification with fail-closed DB check, `bcryptjs` password hashing at cost 12, `requirePermission` RBAC with read-only `viewer` enforcement, SHA-256 hashed single-use password reset tokens, Cloudinary memory uploads, and `escapeRegex` inside `crudFactory.js`).  
However, **15 security findings** were identified across authorization, public data exposure, input validation, XSS/HTML injection, ReDoS, file upload handling, and error handling.

| Severity | Count | Key Themes |
|---|---|---|
| **High** | 4 | RBAC privilege gap on admin toggle; unauthenticated exposure of draft/inactive CMS records; stored XSS/arbitrary `<script>` persistence; missing `nodemailer` + unprotected public spam/DoS surface |
| **Medium** | 7 | Mass assignment of `req.body`; unescaped RegExp ReDoS in 4 routes; MIME-only upload + SVG XSS; HTML injection in emails; `localStorage` JWT; weak password/session revocation; missing security headers & reset rate limiting |
| **Low / Info** | 4 | Raw Mongoose error leakage; `CastError` returning HTTP 500; email case-sensitivity mismatch on auth login/register; unused `/uploads` static mount & dead ESM files |

---

## Detailed Security Findings

### [HIGH-1] Missing Superadmin Guard on `PATCH /api/admins/:id/toggle` (Privilege Gap)
- **Location:** `backend/routes/admins.js:229-269` (compare with `PUT /:id` at `:141`, `PUT /:id/reset-password` at `:284`, and `DELETE /:id` at `:318`).
- **Issue:** Any administrator granted the `admins` permission (not just a `superadmin`) can toggle `isActive` on a `superadmin` account as long as at least one other active `superadmin` exists, because `PATCH /:id/toggle` omits `if (target.role === 'superadmin' && req.user.role !== 'superadmin')`.
- **Impact:** A delegated non-superadmin manager can deactivate `superadmin` accounts.
- **Recommendation:** Add the same `target.role === 'superadmin' && req.user.role !== 'superadmin'` check to `PATCH /api/admins/:id/toggle`, and restrict `admins` RBAC management (or permission assignment) strictly to `superadmin`.

### [HIGH-2] Unauthenticated Public `GET` Endpoints Expose Draft / Inactive Content & Arbitrary Filters
- **Location:**
  - `backend/routes/page.js:23-24` (`GET /api/pages`, `GET /api/pages/:id`)
  - `backend/routes/slider.js:60-61` (`GET /api/sliders`, `GET /api/sliders/:id`)
  - `backend/routes/menu.js:40, 51, 62` (`GET /api/menu`, `GET /api/menu/flat`, `GET /api/menu/:id`)
- **Issue:** These `GET` routes have no `protect` middleware and do not enforce `isActive: true` / `isPublish: true`. Because `crudFactory.getAll` (`backend/controllers/crudFactory.js:32-41`) merges `req.query` filters directly into the MongoDB query, an unauthenticated user can enumerate unpublished/draft pages (including `noIndex: true` pages), inactive sliders, and hidden menus.
- **Impact:** Unauthorized disclosure of unpublished CMS content and draft pages.
- **Recommendation:** Either protect admin read endpoints with `protect` + `requirePermission(...)` and expose dedicated `/public` endpoints that force `{ isActive: true, isPublish: true }`, or enforce those flags when `req.user` is absent.

### [HIGH-3] Stored XSS & Arbitrary Script Injection (`pageBody`, `content`, `headerScripts`, `footerScripts`)
- **Location:**
  - `backend/routes/page.js:49, 84` (`pageBody`)
  - `backend/routes/news.js:32, 47` (`content`)
  - `backend/routes/popUp.js:34, 52` (`content`, `description`)
  - `backend/routes/slider.js:86, 136` (`description`)
  - `backend/routes/settings.js:80-81` (`headerScripts`, `footerScripts`)
- **Issue:** HTML sanitization (`sanitizeRichHtml`) exists **only** on the frontend in `frontend/my-app/app/components/RichTextEditor.js:30-69`. The backend stores arbitrary HTML/JS verbatim in MongoDB. Any authenticated `editor`/`admin` (or API request bypassing the React editor) can store `<script>` payloads or event handlers (`onerror=`). Furthermore, `settings.js` explicitly stores raw `headerScripts` and `footerScripts`.
- **Impact:** Stored XSS if rendered in a public frontend or admin preview.
- **Recommendation:** Add server-side HTML sanitization (e.g., `sanitize-html` / DOMPurify) for rich-text fields (`pageBody`, `content`, `description`, `embedCode`) and restrict `headerScripts`/`footerScripts` updates to `superadmin` only.

### [HIGH-4] Unprotected Public `POST /api/contacts` Spam / Email Flooding / Activity Log Pollution
- **Location:** `backend/routes/contacts.js:15-78`
- **Issue:** `POST /api/contacts` is unauthenticated (public contact form), has **no rate limiting, CAPTCHA, or body length validation**, accepts client-supplied `priority` and `source`, creates a `Contact` document, writes a `RecentActivity` audit record (`line 36`), and attempts to dispatch an admin email (`line 52`) on every request.
- **Impact:** Database flooding, activity-log pollution, and email/SMTP quota exhaustion if `nodemailer` is configured.
- **Recommendation:** Add IP-based rate limiting, strict field length/format validation (e.g., email regex, max message length), strip/default `priority` and `source` for unauthenticated callers, and consider CAPTCHA verification.

---

### [MEDIUM-1] Mass Assignment via Unfiltered `req.body` Passed to Mongoose
- **Location:**
  - `backend/controllers/crudFactory.js:72, 91` (`Model.create(req.body)`, `Model.findByIdAndUpdate(req.params.id, req.body, ...)`)
  - `backend/routes/menu.js:144` (`PUT /api/menu/:id` passes `req.body` directly)
  - `backend/routes/page.js:49, 84`
  - `backend/routes/news.js:32, 47`
  - `backend/routes/slider.js:86, 136`
  - `backend/routes/imageGallery.js:27, 73`
  - `backend/routes/videoGallery.js:26, 44`
  - `backend/routes/popUp.js:34, 52`
  - `backend/routes/recentActivity.js:132, 145`
- **Issue:** Request bodies are not allow-listed before reaching `.create()` / `.findByIdAndUpdate()`. Notably:
  - `PUT /api/menu/:id` (`menu.js:144`) completely bypasses the 3-level hierarchy validation and boolean status checks present in `POST /api/menu`, allowing circular `parent` references or >3 nesting levels.
  - `POST /api/recent-activity` and `PUT /api/recent-activity/:id` (`recentActivity.js:120-151`) allow users with `activity_logs` permission to create or alter audit trail records (`adminId`, `adminName`, `ipAddress`, `action`), and `PUT` omits `runValidators: true`.
- **Recommendation:** Whitelist permitted fields per route/update and make `RecentActivity` append-only via `logActivity` (remove or `superadmin`-restrict mutating endpoints).

### [MEDIUM-2] Unescaped `RegExp` in Search Queries (ReDoS / Query Crash Risk)
- **Location:**
  - `backend/routes/admins.js:45`
  - `backend/routes/attachement.js:83`
  - `backend/routes/recentActivity.js:62`
  - `backend/routes/contacts.js:98`
- **Issue:** While `crudFactory.js:9, 37` properly uses `escapeRegex(...)`, these four route files construct `new RegExp(search.trim(), 'i')` directly from unsanitized `req.query.search`.
- **Impact:** Crafted regex patterns (catastrophic backtracking) can cause high CPU usage (ReDoS) or `SyntaxError` exceptions (`500` error) on characters like `[` or `(`.
- **Recommendation:** Extract `escapeRegex` into a shared utility and apply it across all routes.

### [MEDIUM-3] File Upload Validation Relies Only on Client MIME Type & Allows SVG / ZIP
- **Location:** `backend/middleware/upload.js:49-137`
- **Issue:**
  1. `imageUpload` and `fileUpload` check only `file.mimetype` (supplied by the client multipart header) without inspecting magic bytes or file extensions.
  2. `imageUpload` permits `image/svg+xml` (`upload.js:62`), which can contain `<script>` tags (XSS if opened directly in a browser).
  3. `fileUpload` permits `application/zip` and `application/x-zip-compressed` (`upload.js:114-115`).
- **Recommendation:** Validate file magic bytes (e.g., `file-type`), remove `image/svg+xml` or sanitize SVG files before upload, and evaluate whether ZIP uploads are required.

### [MEDIUM-4] HTML Injection in Outbound Emails
- **Location:**
  - `backend/routes/contacts.js:223` (`POST /api/contacts/:id/reply`)
  - `backend/routes/authRoutes.js:439` (`POST /api/auth/forgot-password`)
- **Issue:** `contacts.js` defines `escapeHtml` at line 7 and uses it on `POST /api/contacts`, **but fails to call `escapeHtml`** on `contact.name` and `replyMessage` in `POST /api/contacts/:id/reply` (`line 223`). Similarly, `authRoutes.js:439` injects `admin.firstName` raw into HTML email.
- **Recommendation:** Apply `escapeHtml` to all user-controlled values interpolated into HTML email templates.

### [MEDIUM-5] JWT Stored in `localStorage` Without Refresh/Revocation Mechanism
- **Location:** `frontend/my-app/app/components/auth/LoginForm.jsx:117`, `frontend/my-app/app/lib/api.js:12`
- **Issue:**
  - JWT (`7d` default expiry) is stored in `localStorage`, making it accessible to any XSS script on the origin.
  - Changing or resetting a password (`authRoutes.js:376, 481`) does not invalidate previously issued JWTs (`protect` does not check a `passwordChangedAt` timestamp or token version).
- **Recommendation:** Prefer `HttpOnly; Secure; SameSite` cookies for session tokens, and store `passwordChangedAt` (or `tokenVersion`) on `Admin` to invalidate older JWTs on password change/reset.

### [MEDIUM-6] Missing HTTP Security Headers (`helmet`) & Unrate-Limited Password Reset
- **Location:** `backend/server.js`, `backend/routes/authRoutes.js:19-41, 481-534`
- **Issue:**
  - No `helmet` middleware is configured in `server.js` (missing `X-Frame-Options`, `X-Content-Type-Options`, `CSP`, `HSTS`, etc.).
  - `loginRateLimiter` uses an unbounded in-memory `Map` keyed by `${ip}:${emailKey}` (vulnerable to memory growth and distributed/multi-email spraying) and is **not** applied to `POST /api/auth/reset-password` or `/reset-password/:token`.
  - No global Express rate limiter is configured.
- **Recommendation:** Add `helmet()`, a global rate limiter (`express-rate-limit`), and apply rate limiting to password reset endpoints.

### [MEDIUM-7] Weak Password Policy & Post-Bootstrap Token Issuance
- **Location:** `backend/routes/authRoutes.js:236, 379, 489`, `backend/routes/admins.js:82, 275`
- **Issue:** Minimum password length is only 6 characters with no complexity check. Additionally, `POST /api/auth/register` (`authRoutes.js:236`) returns a signed JWT `token` for the newly created admin back to the calling `superadmin`.
- **Recommendation:** Enforce stronger password rules (e.g., >= 8–12 chars) and omit returning an impersonation JWT when a `superadmin` creates another admin account.

---

### [LOW / INFORMATIONAL]

1. **Raw Mongoose Error Message Exposure (`400` Responses):**
   - `crudFactory.js:84, 104`, `page.js:65, 95`, `news.js:35, 51`, `admins.js:131, 224, 304`, `menu.js:134, 155`, `seo.js:148, 187, 224`, `contacts.js:76, 202, 258`, `settings.js:118, 166` return `err.message` directly to clients, exposing MongoDB index/schema names.
2. **Invalid ObjectId `CastError` Returns `500` Instead of `400`/`404`:**
   - `crudFactory.js:60, 111`, `menu.js:64, 177`, `contacts.js:160, 265`, `admins.js:138, 231, 281, 311` do not validate `mongoose.Types.ObjectId.isValid(req.params.id)` before querying, causing invalid IDs to throw `CastError` (returning `500` in `getOne`/`remove` or `400` in `update`).
3. **Email Case-Sensitivity Mismatch in `authRoutes.js`:**
   - `authRoutes.js:61` (`login`) and `authRoutes.js:170, 219` (`register`) query `Admin.findOne({ email })` without `.trim().toLowerCase()`, unlike `admins.js:100` and `authRoutes.js:410` (`forgot-password`). If an account is created via API with uppercase letters, login from the frontend (which lowercases `email`) or duplicate checks can mismatch.
4. **Legacy Static `/uploads` Mount & Missing `nodemailer` Dependency:**
   - `server.js:40` serves `backend/uploads` publicly even though uploads now use Cloudinary.
   - `nodemailer` is omitted from `backend/package.json`, disabling `/api/auth/forgot-password` (`503`) and email alerts in `/api/contacts`.
   - `backend/controllers/authController.js` & `backend/models/admin.js` are unmounted dead ESM files.

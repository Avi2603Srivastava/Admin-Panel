# CMS Pro — Production Deployment Guide

Architecture: **Next.js (Vercel)** + **Express.js (Render)** + **MongoDB Atlas** + **Cloudinary** + **GitHub**

---

## 1. Pre-Deployment Preparation (GitHub & Dependencies)

### A. Install Missing Email Dependency (`nodemailer`)
`backend/utils/sendEmail.js` uses `nodemailer` for **Forgot Password** (`POST /api/auth/forgot-password`) and **Contact Form Admin Notifications** (`POST /api/contacts`), but `nodemailer` is not currently listed in `backend/package.json`. Install it before pushing if you want email features enabled in production:

```bash
cd backend
npm install nodemailer
cd ..
```

### B. Fix the `frontend/my-app` Gitlink Before Pushing to GitHub
Currently, `frontend/my-app` is indexed in the root Git repository as a gitlink (`mode 160000`) rather than normal tracked source files, even though `frontend/my-app` has no nested `.git` repository. **If you push without converting it, `frontend/my-app` will be empty on GitHub and Vercel builds will fail.**

Verify and fix safely from the repository root:

```bash
# Check current index entry (if it shows 160000, convert it)
git ls-files --stage frontend/my-app

# Remove the gitlink index entry (keeps all local files intact) and stage real files
git rm --cached frontend/my-app
git add .gitignore backend/.env.example frontend/my-app/.env.example DEPLOYMENT.md
git add frontend/my-app
git status
```

> Confirm `.env` and `frontend/my-app/.env*` (except `.env.example`) do **not** appear in `git status`, then commit and push:

```bash
git commit -m "chore: prepare CMS Pro for Render + Vercel production deployment"
git push origin main
```

---

## 2. MongoDB Atlas Setup

1. Create or open a cluster in [MongoDB Atlas](https://cloud.mongodb.com/).
2. Create a database user under **Database Access** with **Read and write to any database** (store username and password securely; URL-encode special characters in the password).
3. Under **Network Access**:
   - Add your local IP address temporarily if migrating data from your workstation.
   - Add Render outbound IPs or `0.0.0.0/0` (if using Render free/dynamic outbound IPs) so the Render backend can connect.
4. Click **Connect -> Drivers** and copy the `mongodb+srv://...` connection string, targeting the `adminpanel` database:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/adminpanel?retryWrites=true&w=majority
   ```

---

## 3. Cloudinary Setup

All CMS uploads (Pages, News, Sliders, Popups, Image Gallery, Video Thumbnails, Media Library, Admin Profile Avatars, Website Settings logo/favicon) upload via memory buffers to Cloudinary (`backend/utils/cloudinaryUpload.js`). Local disk (`/uploads`) is **not** persistent on Render.

1. Log in to [Cloudinary Console](https://console.cloudinary.com/).
2. From **Dashboard / API Keys**, copy:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
3. Frontend Next.js image configuration (`frontend/my-app/next.config.ts`) already whitelists `https://res.cloudinary.com/**`.

---

## 4. Render Backend Deployment

1. Open [Render Dashboard](https://dashboard.render.com/) -> **New + -> Web Service**.
2. Connect your GitHub repository.
3. Configure service settings:
   - **Name**: `cms-pro-backend` (example)
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Select your instance tier and click **Create Web Service** after adding environment variables below.

---

## 5. Backend Environment Variables (Render)

Add these exact variables in Render **Service -> Environment** (never commit real secrets to GitHub; see `backend/.env.example`):

| Variable | Required | Example / Notes |
| --- | --- | --- |
| `NODE_ENV` | **Yes** | `production` |
| `PORT` | Managed by Render | Leave unset or `10000` (Render injects `PORT`; `server.js` falls back to `5000`) |
| `MONGODB_URI` | **Yes** | Your MongoDB Atlas `mongodb+srv://...` URI |
| `JWT_SECRET` | **Yes** | Generate a strong secret: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Optional | `7d` (default in code) |
| `FRONTEND_URL` | **Yes** | Comma-separated allowed origins, e.g. `https://your-app.vercel.app,https://admin.yourdomain.com` |
| `CLOUDINARY_CLOUD_NAME` | **Yes** | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | **Yes** | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | **Yes** | Cloudinary API secret |
| `SMTP_HOST` | For email | e.g. `smtp.sendgrid.net` or `smtp.gmail.com` |
| `SMTP_PORT` | For email | `587` (STARTTLS) or `465` (SSL) |
| `SMTP_SECURE` | For email | `false` for port `587`, `true` for port `465` |
| `SMTP_USER` | For email | SMTP username (or use `EMAIL_USER`) |
| `SMTP_PASS` | For email | SMTP password / API key (or use `EMAIL_PASS`) |
| `EMAIL_USER` | Fallback | Used if `SMTP_USER` is omitted (Gmail mode if `SMTP_HOST` empty) |
| `EMAIL_PASS` | Fallback | App password used if `SMTP_PASS` is omitted |
| `EMAIL_FROM` | Recommended | `"CMS Pro <no-reply@yourdomain.com>"` |

After Render deploys, copy the backend URL (for example, `https://cms-pro-backend.onrender.com`).

---

## 6. Vercel Frontend Deployment

1. Open [Vercel Dashboard](https://vercel.com/new) -> **Import Project** -> select your GitHub repository.
2. Configure **Project Settings**:
   - **Framework Preset**: `Next.js` (auto-detected)
   - **Root Directory**: `frontend/my-app`
   - **Install Command**: `npm install`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next` (default)
3. Add environment variables (Section 7) before clicking **Deploy**.

---

## 7. Frontend Environment Variables (Vercel)

Add in Vercel **Project -> Settings -> Environment Variables** (Production & Preview):

| Variable | Required | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | **Yes** | `https://cms-pro-backend.onrender.com` (backend origin; trailing `/` or `/api` is safely normalized) |

> **Security Note:** Never add `JWT_SECRET`, `MONGODB_URI`, `CLOUDINARY_API_SECRET`, or SMTP credentials to Vercel (`NEXT_PUBLIC_*` variables are embedded into client JavaScript bundles).

After Vercel deploys, copy your production URL (for example, `https://cms-pro.vercel.app`).

---

## 8. CORS Configuration

In `backend/server.js`, CORS reads `process.env.FRONTEND_URL` as a comma-separated list of exact origins (stripping any trailing slashes).

1. Update `FRONTEND_URL` on Render with your exact Vercel URL(s), e.g.:
   ```text
   https://cms-pro.vercel.app
   ```
   Or with a custom domain + Vercel domain:
   ```text
   https://cms.yourdomain.com,https://cms-pro.vercel.app
   ```
2. Save environment changes on Render so the service restarts cleanly.
3. Also remember `POST /api/auth/forgot-password` uses the first origin in `FRONTEND_URL` to construct password reset links (`${frontendBase}/resetPassword?token=...`). Put your primary user-facing domain first.

---

## 9. Custom Domain Configuration (Optional)

1. **Frontend domain (Vercel):**
   - Vercel Project -> **Settings -> Domains** -> add e.g. `admin.yourdomain.com`.
   - Create the CNAME/A DNS record instructed by Vercel.
2. **Backend domain (Render):**
   - Render Service -> **Settings -> Custom Domains** -> add e.g. `api.yourdomain.com`.
   - Add the CNAME DNS record instructed by Render.
3. Update `NEXT_PUBLIC_API_URL=https://api.yourdomain.com` on Vercel (and redeploy Vercel, because `NEXT_PUBLIC_*` vars are baked at build time).
4. Update `FRONTEND_URL=https://admin.yourdomain.com` on Render.

---

## 10. SSL / HTTPS Verification

Both Vercel and Render issue automatic TLS certificates via Let's Encrypt once DNS propagates:

```bash
curl -I https://your-backend-service.onrender.com/api/health
curl -I https://your-frontend.vercel.app
```

Confirm both return `HTTP/2 200` over `https://` with valid certificates and no mixed-content warnings in Browser DevTools.

---

## 11. Local MongoDB -> MongoDB Atlas Migration

Do **not** overwrite an existing production database without taking a snapshot first.

### Step 1: Install MongoDB Database Tools
Ensure `mongodump`, `mongorestore`, and `mongosh` are installed ([MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools)).

### Step 2: Back Up Local Database (`adminpanel`)

```bash
mongodump --uri="mongodb://127.0.0.1:27017/adminpanel" --out=./mongo-backup
```

### Step 3: Restore into MongoDB Atlas

```bash
mongorestore --uri="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/adminpanel" --nsInclude="adminpanel.*" ./mongo-backup/adminpanel
```

*(If your Atlas target database already has test data you intend to replace cleanly, inspect it first or use `--drop` only after verifying backups.)*

### Step 4: Verify Collections, Counts, Admins & References

Connect using `mongosh` and compare local vs Atlas document counts across all CMS models (`admins`, `menus`, `pages`, `sliders`, `news`, `popups`, `imagegalleries`, `videogalleries`, `fbgalleries`, `attachments`, `recentactivities`, `contacts`, `websitesettings`, plus SEO if present):

```javascript
mongosh "mongodb+srv://<username>:<password>@<cluster>.mongodb.net/adminpanel"

// Inside mongosh:
db.getCollectionNames().forEach((c) => print(c, db.getCollection(c).countDocuments()));

// Verify admin accounts and roles (superadmin / admin)
db.admins.find({}, { firstName: 1, lastName: 1, email: 1, role: 1, isActive: 1, password: 0 });

// Verify Menu <-> Page ObjectId references remain valid
db.pages.find({ menu: { $ne: null } }, { title: 1, menu: 1 }).forEach((p) => {
  const m = db.menus.findOne({ _id: p.menu });
  if (!m) print("Missing menu reference for page:", p._id, p.title);
});
```

### Step 5: Verify Legacy Local Upload Paths
If any legacy records still contain local `/uploads/...` URLs instead of `https://res.cloudinary.com/...`, re-upload those assets through the CMS UI or Media Library after deployment, because Render does not retain local disk files across deploys.

---

## 12. Post-Deployment Testing Checklist

1. **Backend Health Check**:
   ```bash
   curl https://your-backend-service.onrender.com/api/health
   # Expected: {"status":"OK","database":"connected",...}
   ```
2. **Unauthenticated Security Gate**:
   ```bash
   curl -i https://your-backend-service.onrender.com/api/dashboard/stats
   # Expected: HTTP 401 Unauthorized
   ```
3. **CORS Check**:
   Open your Vercel frontend (`/login`) and verify browser DevTools Network tab shows no CORS errors.
4. **Authentication & RBAC**:
   - Log in with an existing `superadmin` account (or bootstrap first account via `/signup` if DB has 0 admins).
   - Verify `/Dashboard` loads stats, profile avatar, and sidebar modules according to permissions.
5. **CRUD & Cloudinary Upload**:
   - Create or edit a Page/Slider/Video Gallery item (confirm the new `RichTextEditor` works in dark and light mode without errors).
   - Upload an image/avatar in Settings or Media Library and verify the stored URL starts with `https://res.cloudinary.com/...`.
6. **Public Endpoints**:
   - Test `POST /api/contacts` and verify response (`emailNotified` will be `true` once `nodemailer` + SMTP env vars are configured).

---

## 13. Common Deployment Errors & Solutions

| Error / Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Vercel build fails saying `package.json` not found in `frontend/my-app` | `frontend/my-app` is still a `160000` gitlink on GitHub | Run `git rm --cached frontend/my-app && git add frontend/my-app`, commit, and push |
| `Origin not allowed by CORS` (`403`) | `FRONTEND_URL` on Render does not match Vercel URL (including `https://`, custom domain, or preview URL) | Add exact Vercel origin(s) comma-separated to `FRONTEND_URL` on Render |
| `503 Service Unavailable` on protected routes / `/api/health` | `MONGODB_URI` wrong, password unescaped, or Atlas Network Access blocks Render IP | URL-encode password, check Atlas IP allowlist (`0.0.0.0/0`), inspect Render logs |
| `Fatal: JWT_SECRET is required` or `500` on login | `JWT_SECRET` missing in Render environment | Set a 64+ character `JWT_SECRET` in Render Environment |
| Password reset returns `503` (`transport library unavailable`) | `nodemailer` was not installed in `backend/package.json` | Run `cd backend && npm install nodemailer`, push, and set `SMTP_*`/`EMAIL_*` env vars |
| Frontend calls `http://localhost:5000` in production | `NEXT_PUBLIC_API_URL` missing when Vercel built the app | Set `NEXT_PUBLIC_API_URL` in Vercel and trigger a fresh **Redeploy** |
| Media uploads return `500` on Render | Missing/wrong `CLOUDINARY_*` env vars | Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` on Render |

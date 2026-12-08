# Next Steps Guide

This guide lists everything you need to do next: starting the servers and application, running tests, cleaning up the `_not_required/` folder, and optionally deploying or pushing to GitHub.

---

## 1. Remove Unneeded Reference Files

All files that are **not required** to run the production application have been moved into `_not_required/`:

- `_not_required/Task 4/` — Downloaded EdVyro Task 4 reference pack
- `_not_required/test_runner.js` — Legacy Task 1 static test script (superseded by `rest-api/tests/frontend.test.js`)
- `_not_required/screenshots/` — Legacy Task 1 viewport PNGs
- `_not_required/test_crud.sh` — Ad-hoc curl script (superseded by `rest-api/tests/api.test.js`)

**What to do:** Move `_not_required/` out of this folder (or delete it) whenever you are ready so only the clean production project remains.

---

## 2. How to Start the Servers & Application Locally

You need **two terminals** running side by side (one for the backend API, one for the frontend).

### Terminal 1 — Start the Backend API (`rest-api/`)

```powershell
cd rest-api
npm install        # Only needed the first time
npm start
```

- The API starts at: `http://localhost:3000`
- Verify it is healthy by opening: `http://localhost:3000/api/health` (or `/api/ready`)
- SQLite database is automatically created and seeded from `rest-api/data/internships.db` / `internships.json` on first run.

### Terminal 2 — Start the Frontend (`Responsive Board/`)

From the root folder (`Responsive Board/`):

```powershell
python -m http.server 8000
```

*(Alternative without Python: `npx serve . -l 8000`)*

### Open the Application

Open your browser and go to:

- **App URL:** `http://localhost:8000`

You should see the 5 internships loaded from the backend API, working search & domain filters, and the **Apply Now** modal on each card that saves applications into SQLite.

---

## 3. Run the Automated Test Suite

To run all 17 backend API, security, and headless Chrome frontend integration tests:

```powershell
cd rest-api
npm test
```

---

## 4. Commit & Push to GitHub

Once you have moved/deleted `_not_required/`:

```powershell
git status
git add .
git commit -m "Complete Task 3 & Task 4: secure integration, logging, health checks, and cleanup"
git push origin master
```

---

## 5. Optional: Live Deployment & Walkthrough Video

If you want to deploy the app publicly for your portfolio/submission:

1. **Deploy Backend (`rest-api/`):** Host on Render, Railway, or Fly.io with:
   - Start command: `npm start`
   - Health check path: `/api/health`
   - Environment variables: `NODE_ENV=production`, `CORS_ORIGIN=https://<your-frontend-url>`, `PORT=3000`
2. **Deploy Frontend (`index.html`, `style.css`, `script.js`):** Host on GitHub Pages, Netlify, or Vercel.
   - Update `<meta name="api-base-url" content="https://<your-backend-url>">` in `index.html` before deploying.
3. **Record Walkthrough:** Record a ~2-minute video demonstrating the live board, search/filter, application submission, error/duplicate handling, `/api/health`, and `npm test`, then upload to Google Drive (shared as *"Anyone with the link"*).

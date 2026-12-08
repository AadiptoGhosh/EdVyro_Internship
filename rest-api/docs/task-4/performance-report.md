# Task 4 Performance Report

| Check | How It Was Checked | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend Asset Sizes** | PowerShell `Get-Item index.html, style.css, script.js` | Lightweight, framework-free static assets | `index.html`: 10,348 B, `style.css`: 17,300 B, `script.js`: 20,204 B (~47.8 KB total) | Pass |
| **API Request Efficiency** | Inspection of `script.js` | Single `GET /api/internships?limit=100` on load; client-side filtering without extra network calls | 1 initial `GET`; search & domain filtering run in memory | Pass |
| **Duplicate Request Prevention** | `frontend.test.js` Test 8–10 (`window.__postCount`) | In-flight guard prevents duplicate `POST` calls on double-submit | Rapid double-submit fired only `1` `POST` request | Pass |
| **Rendering & Layout** | Inspection of `script.js` & `style.css` | Single `innerHTML` batch update per `render()`; CSS Grid/Flexbox; no heavy animations | Batched card rendering; lightweight CSS transitions | Pass |
| **Database Query Efficiency** | Inspection of `schema.sql` & `internshipController.js` | Indexed primary key lookups, `UNIQUE (internship_id, applicant_email)` index, `LIMIT/OFFSET` pagination | Parameterized indexed queries and lightweight `SELECT 1` health check | Pass |

*Note: External Lighthouse / WebPageTest benchmarks were not run in this local environment.*

# Task 4 Test Report

**Command Executed:** `cd "REST API" && npm test` (`node --test tests/*.test.js`)  
**Execution Date:** 2026-12-08  
**Result:** 17 Passed, 0 Failed (duration: ~10.8s)

| Suite | What Was Checked | How It Was Checked | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `tests/api.test.js` | Helmet security headers & hidden `X-Powered-By` | HTTP `GET /api/internships` via `fetch` | `nosniff`, `SAMEORIGIN`, `CSP` present; `X-Powered-By` absent | All expected headers present; `X-Powered-By` null | Pass |
| `tests/api.test.js` | Health check (`GET /api/health`) | HTTP `GET /api/health` querying SQLite `SELECT 1` | HTTP `200`, `status: "healthy"`, `database: "connected"` | HTTP `200`, `status: "healthy"`, `database: "connected"` | Pass |
| `tests/api.test.js` | Seeded internships list | HTTP `GET /api/internships?limit=10` | HTTP `200` with 5 seeded records | HTTP `200` returned 5 records | Pass |
| `tests/api.test.js` | Application submission & SQLite persistence | `POST /api/internships/INT-101/applications` + `SELECT` check | HTTP `201` and persisted row in `applications` | HTTP `201`; row verified in SQLite | Pass |
| `tests/api.test.js` | Duplicate application conflict | Re-submit same email to `INT-101` | HTTP `409 Conflict` | HTTP `409` returned | Pass |
| `tests/api.test.js` | Server-side validation (name, email, `:id`, 404) | `POST` invalid payloads and nonexistent ID `INT-9999` | HTTP `400` for invalid inputs; `404` for `INT-9999` | HTTP `400` and `404` returned as expected | Pass |
| `tests/api.test.js` | Parameterized SQL safety | `POST` name containing apostrophe (`O'Reilly`) | Stored safely; `internships` table intact (5 rows) | HTTP `201`; 5 rows intact | Pass |
| `tests/api.test.js` | Rate limiting on application submissions | Burst `POST` requests to `INT-103` | HTTP `429 Too Many Requests` triggered | HTTP `429` returned after limit | Pass |
| `tests/frontend.test.js` | API failure & Retry recovery | Chrome CDP with simulated `503`, then `#retry-btn` click | `#error-state` shown on `503`; 5 cards loaded on retry | Error state shown; 5 cards rendered on retry | Pass |
| `tests/frontend.test.js` | Loading state markup | Chrome CDP DOM inspection | `#loading-state` and `.spinner` present | Verified present | Pass |
| `tests/frontend.test.js` | Search, domain filter, and Reset | Chrome CDP input/change/click events | `SQL` -> 2, `+ Data Analytics` -> 1, Reset -> 5 | Counts `2`, `1`, `5` | Pass |
| `tests/frontend.test.js` | Client-side form validation | Chrome CDP empty submit & invalid email submit | Required field & email format errors displayed | Validation errors displayed | Pass |
| `tests/frontend.test.js` | Submission confirmation, duplicate 409, double-submit guard | Chrome CDP double-submit & duplicate email submit | Only 1 `POST` fired; `201` success; `409` error | `POST` count `1`; success & duplicate banners shown | Pass |
| `tests/frontend.test.js` | Mobile `360px` responsiveness & modal fit | Chrome CDP `Emulation.setDeviceMetricsOverride(360x640)` | `scrollWidth <= clientWidth` and modal fits viewport | No horizontal overflow; modal fits within `360px` | Pass |

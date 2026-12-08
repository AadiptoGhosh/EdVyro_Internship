# Task 3 Integration & Security Test Report

**Test Runner:** `node --test tests/*.test.js` (`npm test` inside `REST API/`)  
**Execution Date:** 2026-12-07  
**Total Executed:** 15 test cases (10 backend API tests + 5 end-to-end Chrome CDP frontend integration test groups covering all 11 frontend criteria)  
**Overall Result:** 15 Passed, 0 Failed

---

## 1. Backend API Tests (`tests/api.test.js`)

| # | Test Performed | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Security headers check on `GET /api/internships` | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy` present; `X-Powered-By` absent | All expected Helmet headers present; `X-Powered-By` absent | Pass |
| 2 | Fetch seeded internships (`GET /api/internships?limit=10`) | HTTP `200` with `success: true` and 5 internship records | HTTP `200` returned 5 seeded internship records | Pass |
| 3 | Valid application submission (`POST /api/internships/INT-101/applications`) | HTTP `201` with created record; row persisted in SQLite `applications` table | HTTP `201` returned; SQLite query confirmed persisted row | Pass |
| 4 | Duplicate application submission (same internship ID + email) | HTTP `409 Conflict` with JSON error message | HTTP `409` returned with duplicate application error message | Pass |
| 5 | Missing `applicant_name` in application payload | HTTP `400 Bad Request` with validation error JSON | HTTP `400` returned with `success: false` | Pass |
| 6 | Invalid `applicant_email` format (`not-a-valid-email`) | HTTP `400 Bad Request` with validation error JSON | HTTP `400` returned with `success: false` | Pass |
| 7 | Invalid internship ID parameter (`bad$id!`) | HTTP `400 Bad Request` with ID format error JSON | HTTP `400` returned with `success: false` | Pass |
| 8 | Nonexistent internship ID (`INT-9999`) | HTTP `404 Not Found` with error JSON | HTTP `404` returned with `success: false` | Pass |
| 9 | Parameterized SQL check with apostrophe/SQL-like input (`O'Reilly`) | Safely stored as literal string; `internships` table unaffected (5 rows) | HTTP `201` returned; `internships` count remained 5 | Pass |
| 10 | Excessive requests to `POST /api/internships/INT-103/applications` | Rate limiter returns HTTP `429 Too Many Requests` | HTTP `429` returned after exceeding configured limit | Pass |

---

## 2. Frontend Integration Tests (`tests/frontend.test.js`)

| # | Test Performed | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1–2 | API unavailable on initial load, followed by clicking **Try Again** when API recovers | `#error-state` becomes visible on `503`; clicking `#retry-btn` fetches and renders 5 cards | `#error-state` displayed on `503`; retry rendered all 5 cards | Pass |
| 3 | Loading indicator markup presence | `#loading-state` with `.spinner` present for initial fetch state | `#loading-state` and `.spinner` verified in DOM | Pass |
| 4–5 | Search (`SQL`), combined domain filter (`Data Analytics`), and Reset | Search returns 2 cards; combined filter returns 1 card; reset restores 5 cards | Counts matched `2`, `1`, and `5` respectively | Pass |
| 6–7 | Open modal, submit empty form, and submit invalid email | Required field errors shown for name and email; invalid email rejected | Validation messages displayed for empty fields and invalid email | Pass |
| 8–10 | Submit valid application (with double-submit in flight), then re-submit duplicate email | Double-submit fires only 1 `POST` request; `201` shows success banner; duplicate triggers `409` error banner | `POST` count was `1`; success banner shown; duplicate displayed `409` error | Pass |

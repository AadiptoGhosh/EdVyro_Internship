# Task 4 Regression Report

**Command Executed:** `cd "REST API" && npm test`  
**Execution Date:** 2026-12-08  
**Result:** 17 Passed, 0 Failed

| # | Regression Check | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Internship records load from API | 5 seeded records rendered from `GET /api/internships` | 5 cards rendered | Pass |
| 2 | Search works | Searching `SQL` filters to matching cards | 2 matching cards rendered | Pass |
| 3 | Domain filtering works | Selecting `Data Analytics` + `SQL` narrows results | 1 matching card rendered; Reset restores 5 | Pass |
| 4 | Loading state works | `#loading-state` spinner present for fetch state | Verified in DOM | Pass |
| 5 | Failure state works | `#error-state` shown when API returns `503` | Error state visible | Pass |
| 6 | Retry works | Clicking `#retry-btn` recovers and loads 5 cards | 5 cards loaded | Pass |
| 7 | Application form opens correctly | Clicking **Apply Now** opens `#apply-modal` with internship title & ID | Modal opened with title and ID | Pass |
| 8 | Form validation works | Empty fields and invalid email show inline errors | Validation messages displayed | Pass |
| 9 | Valid applications are submitted | `POST /api/internships/:id/applications` returns `201` and shows confirmation | `201` returned; confirmation displayed | Pass |
| 10 | Applications persist in SQLite | Row stored in `applications` table | Verified via SQLite `SELECT` | Pass |
| 11 | Invalid applications are rejected | Missing name / invalid email / bad ID return `400`; missing internship returns `404` | `400` and `404` returned | Pass |
| 12 | Duplicate applications handled | Re-applying with same email returns `409` | `409` returned; error displayed in UI | Pass |
| 13 | Rate limiting works | Burst `POST` requests return `429` | `429` returned | Pass |
| 14 | Health-check endpoint works | `GET /api/health` checks SQLite and returns `200` | `200` with `status: "healthy"`, `database: "connected"` | Pass |
| 15 | Backend starts & logs cleanly | Server starts, connects to SQLite, and logs with ISO timestamps | Startup and request logs verified | Pass |
| 16 | Frontend connects & fits mobile `360px` | Cross-origin requests succeed; no horizontal overflow on `360x640` | Verified in Chrome CDP | Pass |

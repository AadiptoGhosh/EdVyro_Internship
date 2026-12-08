# Task 4 Security Review

| Control | How It Was Checked | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Rate Limiting** | `api.test.js` Test 10 & `security.js` inspection | `/api` limited to 100/15m; `POST /api/internships/:id/applications` limited to 10/15m (`429`) | HTTP `429` returned on burst requests | Pass |
| **Secure HTTP Headers** | `api.test.js` Test 1 (`helmet`) | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy` set; `X-Powered-By` hidden | Verified in HTTP response headers | Pass |
| **Parameterized SQL** | `api.test.js` Test 9 & `internshipController.js` / `db.js` inspection | All queries use `?` placeholders; zero string concatenation | Verified; apostrophe/SQL-like input handled safely | Pass |
| **CORS Configuration** | `security.js` inspection & `frontend.test.js` cross-origin calls | Configured `CORS_ORIGIN` + `localhost`/`127.0.0.1` in non-production; no wildcard `*` | Cross-origin local requests succeeded; non-allowed origins rejected | Pass |
| **Client & Server Validation** | `api.test.js` Tests 5–8 & `frontend.test.js` Tests 6–7 | Independent client & server validation for name, email, and `:id` | Invalid inputs rejected with `400`/`404` | Pass |
| **Duplicate Application Protection** | `api.test.js` Test 4 & `schema.sql` | `UNIQUE (internship_id, applicant_email)` returns `409 Conflict` | HTTP `409` returned | Pass |
| **Safe Error Handling & Logging** | `errorHandler.js` & `logger.js` inspection + test output | No stack traces, raw DB errors, or applicant PII in responses or logs | Logs contain only IDs/status/duration; responses are clean JSON | Pass |
| **Secrets & Credentials** | Repository inspection (`.gitignore`, `.env.example`) | No hardcoded secrets or `.env` committed | `.env` ignored by `.gitignore`; `.env.example` contains only non-secret defaults | Pass |

# Internship Board REST API

Node.js, Express, and SQLite REST API for the Responsive Internship Board (`../`), supporting internship CRUD (Task 2) and secure internship application submissions (Task 3).

---

## Installation & Execution

```bash
cd rest-api
npm install
npm start
```

The API listens on `http://localhost:3000` by default (override via `.env`; see `.env.example`) and automatically initializes and seeds `database/internships.db` on first start.

To initialize/seed the database manually:
```bash
npm run seed
```

---

## Frontend-Backend Integration

The frontend in `../index.html` and `../script.js` fetches live internship records from:
- `GET http://localhost:3000/api/internships?limit=100`

And submits applications from each internship card's **Apply Now** modal to:
- `POST http://localhost:3000/api/internships/:id/applications`

---

## API Endpoints

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API info and endpoint directory | `200` |
| `GET` | `/api/health` | Server & SQLite database connectivity health check | `200`, `503` |
| `GET` | `/api/internships?page=1&limit=10` | Paginated list of internships | `200`, `400` |
| `GET` | `/api/internships/:id` | Single internship details | `200`, `400`, `404` |
| `POST` | `/api/internships` | Create internship | `201`, `400` |
| `PUT` | `/api/internships/:id` | Update internship | `200`, `400`, `404` |
| `DELETE` | `/api/internships/:id` | Delete internship | `200`, `400`, `404` |
| `POST` | `/api/internships/:id/applications` | Submit an internship application | `201`, `400`, `404`, `409`, `429` |

---

## Application Submission (`POST /api/internships/:id/applications`)

### Request Body
```json
{
  "applicant_name": "Priya Sharma",
  "applicant_email": "priya.sharma@example.com"
}
```

### Validation Rules
- **`:id`**: 1–50 characters (`[A-Za-z0-9_-]`), must reference an existing internship (`404` if not found) with `applications_open = 1`.
- **`applicant_name`**: Required string, 2–100 characters, starting with a letter (`400` if missing/invalid).
- **`applicant_email`**: Required valid email format, normalized to lowercase (`400` if missing/invalid).
- **Duplicate check**: Enforced by SQLite `UNIQUE (internship_id, applicant_email)` constraint (`409 Conflict` if already applied).

---

## Security Measures

- **Rate Limiting (`express-rate-limit`)**: `100` requests / 15 min on `/api`, and `10` requests / 15 min on `POST /api/internships/:id/applications` (`429`).
- **Secure HTTP Headers (`helmet`)**: Sets standard security headers and hides `X-Powered-By`.
- **Parameterized SQL Queries**: All SQLite queries use `?` placeholders.
- **CORS (`cors`)**: Restricts origins to `CORS_ORIGIN` (and `localhost` / `127.0.0.1` in non-production).
- **Safe Error Handling**: Consistent JSON errors with no stack traces or raw database errors exposed.

See [docs/task-3/security-checklist.md](docs/task-3/security-checklist.md) for details.

---

## Logging & Health Check

- **Structured Logging (`src/utils/logger.js`)**: Logs server startup/shutdown, SQLite connection lifecycle, HTTP requests (`method`, `path`, `statusCode`, `durationMs`), application submission outcomes, and errors with ISO timestamps and `INFO` / `WARN` / `ERROR` severity levels. Never logs applicant names, email addresses, or request bodies.
- **Health Check (`GET /api/health`)**: Executes `SELECT 1 AS ok` against SQLite and returns HTTP `200` (`status: "healthy"`, `database: "connected"`) or HTTP `503` (`status: "unhealthy"`, `database: "disconnected"`).

---

## Running Tests

Run the full backend and frontend integration test suite (uses Node.js built-in `node --test` and headless Chrome CDP):

```bash
cd rest-api
npm test
```

See [docs/task-3/test-report.md](docs/task-3/test-report.md) and [docs/task-4/test-report.md](docs/task-4/test-report.md) for recorded test results.

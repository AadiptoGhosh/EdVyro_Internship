# Responsive Internship Board

**LIVE SERVER: https://responsive-job-board.netlify.app/**

---

**VIDEO WALKTHROUGH: https://drive.google.com/drive/folders/1UYyNjimoN8FInxIdb-AG1vTotDjEX4XY?usp=sharing**

---

An accessible, responsive, and framework-free internship listing interface built with modern semantic **HTML5**, **CSS3**, **Vanilla JavaScript (ES6+)**, and **JSON**.

This project provides an intuitive search and filtering experience for discovering student and early-career internship opportunities across engineering, design, data analytics, and cyber security.

---

## Table of Contents

- [Features](#features)
- [Design & Accessibility](#design--accessibility)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Responsive Testing & Breakpoints](#responsive-testing--breakpoints)
- [Screenshots](#screenshots)
- [How to Run Locally](#how-to-run-locally)
- [REST API](#rest-api)
- [Automated Testing](#automated-testing)
- [Deployment & GitHub Instructions](#deployment--github-instructions)

---

## Features

- **Dynamic Data Rendering:** Loads internship cards dynamically from `data/internships.json` without hardcoding records.
- **Card Metadata:** Displays role title, domain, work mode (*Remote*, *Hybrid*, *On-site*), location, required skill badges, number of openings, and reference ID. Supports optional company name when provided in the dataset.
- **Real-Time Keyword Search:** Dynamically filters internships as you type across role title, domain, location, and required skills.
- **Dynamic Domain Filter:** Automatically extracts unique domains from the dataset and populates the dropdown filter options.
- **Simultaneous Filtering:** Keyword search and domain filter work in concert.
- **Complete UI States:**
  - **Default State:** Displays all available internships with total count announcement.
  - **Empty State:** Shows a clean, user-friendly message when no records match, including a one-click *"Clear All Filters"* button.
  - **Error State:** Catches network/parsing issues and presents a friendly error message along with a *"Try Again"* retry button.
  - **Loading State:** Displays a lightweight spinner while fetching data.

---

## Design & Accessibility

- **Visual Direction:** Clean, modern, minimal layout with a soft neutral background (`#f8fafc`), deep purple primary accent (`#6d28d9`), subtle borders, and rounded cards.
- **Semantic HTML5:** Built using `<header>`, `<main>`, `<section>`, `<form role="search">`, `<label for="...">`, and `<article>` tags.
- **Accessible Screen Reader Announcements:** Integrated ARIA live region (`aria-live="polite"` / `role="status"`) announces matching counts dynamically upon search or filter changes.
- **Keyboard Navigation:** Full keyboard navigation support (Tab / Shift+Tab, Enter, Space).
- **Focus Indicators:** High-contrast visible focus rings (`:focus-visible`) for all interactive elements.
- **Skip Link:** Includes a keyboard-accessible *"Skip to main content"* link at the top of the DOM.
- **WCAG AA Compliance:** Strict color contrast across text, badges, and interactive controls.

---

## Technology Stack

- **HTML5:** Semantic markup and accessibility landmarks.
- **CSS3:** Custom properties (CSS variables), CSS Grid, Flexbox, media queries (zero CSS frameworks).
- **Vanilla JavaScript (ES6+):** Pure DOM manipulation, Fetch API, and reactive state management (no frontend frameworks or external libraries).
- **JSON:** Seed dataset of internship records.

---

## Project Structure

```text
responsive-internship-board/
│
├── index.html              # Semantic HTML5 markup and application modal
├── style.css               # Responsive styling, color tokens, and media queries
├── script.js               # Vanilla JavaScript API integration, filtering, and validation
├── README.md               # Project documentation
├── NEXT_STEPS.md           # Startup, verification, cleanup, and deployment guide
└── rest-api/               # Node.js + Express + SQLite REST API
    ├── src/                # Server, routes, controllers, DB helper, middleware, logger
    ├── database/           # SQLite schema & database file
    ├── data/               # Seed dataset (internships.json)
    ├── tests/              # Automated backend & frontend integration tests
    ├── docs/               # Task 3 & Task 4 QA, security, and regression reports
    ├── package.json        # Dependencies and scripts
    └── README.md           # Backend API documentation
```

---

## Responsive Testing & Breakpoints

The board is tested and verified across standard device viewports:

| Viewport | Target Device | Layout Behavior | Result |
| :--- | :--- | :--- | :--- |
| **360px** | Mobile Devices | 1-column card list, stacked controls, full touch targets (44px min height), no horizontal overflow. | ✅ Pass |
| **768px** | Tablets / Small Laptops | 2-column responsive grid, inline flex filter controls, balanced spacing. | ✅ Pass |
| **1024px+** | Desktop & Ultra-wide | 3-column grid (`repeat(3, 1fr)`), comfortable gutters, cards hover lift. | ✅ Pass |

---

## Screenshots

### 1. Desktop View (1280px)
![Desktop View](screenshots/desktop-1280px.png)

### 2. Tablet View (768px)
![Tablet View](screenshots/tablet-768px.png)

### 3. Mobile View (360px)
![Mobile View](screenshots/mobile-360px.png)

### 4. Real-time Search & Filter Active
![Search and Filter Active](screenshots/search-filter-active.png)

### 5. Empty State (Zero Matches)
![Empty State](screenshots/empty-state.png)

### 6. Error State (Network Failure & Retry)
![Error State](screenshots/error-state.png)

---

## How to Run Locally

Because the application fetches `data/internships.json` via the native `fetch` API, it must be served through a local HTTP server (browsers restrict `file://` fetch due to CORS security policies).

### Option 1: Python (Built-in)
```bash
# Navigate to the project directory
cd "Responsive Board"

# Start a simple HTTP server on port 8000
python -m http.server 8000
```
Open your browser and navigate to: `http://localhost:8000`

### Option 2: Node.js (Built-in `npx serve`)
```bash
npx serve .
```

### Option 3: VS Code Live Server
Right-click on `index.html` and select **"Open with Live Server"**.

---

## REST API

A Node.js, Express, and SQLite REST API for managing internship records and applications lives in the `rest-api/` directory.

### Install & Start

```bash
cd rest-api
npm install
npm start
```

The server starts on `http://localhost:3000` (configure `PORT` or `DB_PATH` via `.env`; see `rest-api/.env.example`) and automatically initializes and seeds `database/internships.db` on first run. You can also run `npm run seed` to initialize/seed the database manually.

### Endpoints

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API health check & endpoint directory | `200` |
| `GET` | `/api/health` | Server & SQLite database health check | `200`, `503` |
| `GET` | `/api/internships?page=1&limit=10` | Paginated list of internships | `200`, `400` |
| `GET` | `/api/internships/:id` | Get a single internship by ID | `200`, `400`, `404` |
| `POST` | `/api/internships` | Create a new internship | `201`, `400` |
| `PUT` | `/api/internships/:id` | Update an existing internship (partial or full) | `200`, `400`, `404` |
| `DELETE` | `/api/internships/:id` | Delete an internship by ID | `200`, `400`, `404` |
| `POST` | `/api/internships/:id/applications` | Submit a validated application for an internship | `201`, `400`, `404`, `409`, `429` |

### `curl` Examples

#### 1. List Internships (`GET /api/internships`)
```bash
curl "http://localhost:3000/api/internships?page=1&limit=1"
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "INT-101",
      "title": "Frontend Developer Intern",
      "domain": "Web Development",
      "mode": "Remote",
      "location": "Bengaluru, India",
      "skills": ["HTML", "CSS", "JavaScript"],
      "openings": 3,
      "duration_weeks": 12,
      "applications_open": true
    }
  ],
  "pagination": {
    "total_records": 5,
    "current_page": 1,
    "limit": 1,
    "total_pages": 5
  }
}
```

#### 2. Create Internship (`POST /api/internships`)
`mode` must be `"Remote"`, `"Hybrid"`, or `"On-site"`, and `openings` must be a positive integer. `id` is optional (auto-generates `INT-XXX` if omitted).
```bash
curl -X POST http://localhost:3000/api/internships \
  -H "Content-Type: application/json" \
  -d '{
    "id": "INT-999",
    "title": "Backend API Intern",
    "domain": "Backend Development",
    "mode": "Remote",
    "location": "Pune, India",
    "skills": ["Node.js", "Express", "SQLite"],
    "openings": 2,
    "duration_weeks": 12,
    "applications_open": true
  }'
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Internship created successfully.",
  "data": {
    "id": "INT-999",
    "title": "Backend API Intern",
    "domain": "Backend Development",
    "mode": "Remote",
    "location": "Pune, India",
    "skills": ["Node.js", "Express", "SQLite"],
    "openings": 2,
    "duration_weeks": 12,
    "applications_open": true
  }
}
```

#### 3. Update Internship (`PUT /api/internships/:id`)
```bash
curl -X PUT http://localhost:3000/api/internships/INT-999 \
  -H "Content-Type: application/json" \
  -d '{"openings": 4, "mode": "Hybrid"}'
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Internship updated successfully.",
  "data": {
    "id": "INT-999",
    "title": "Backend API Intern",
    "domain": "Backend Development",
    "mode": "Hybrid",
    "location": "Pune, India",
    "skills": ["Node.js", "Express", "SQLite"],
    "openings": 4,
    "duration_weeks": 12,
    "applications_open": true
  }
}
```

#### 4. Delete Internship (`DELETE /api/internships/:id`)
```bash
curl -X DELETE http://localhost:3000/api/internships/INT-999
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Internship deleted successfully.",
  "data": {
    "id": "INT-999"
  }
}
```

### Task 3 & Task 4 Integration, Security & Quality Docs

The frontend (`index.html`, `script.js`, `style.css`) loads internships from `GET /api/internships` and submits applications via `POST /api/internships/:id/applications` with client-side & server-side validation, Helmet headers, CORS, rate limiting, structured logging, health checks, and parameterized SQLite queries.

**Configuring the Frontend API URL:**
By default, `script.js` connects to `http://localhost:3000`. For deployed environments, set `<meta name="api-base-url" content="https://your-api-domain.example">` in `index.html` (or set `window.INTERNSHIP_API_BASE_URL` before `script.js` loads).

- Backend documentation: [`rest-api/README.md`](rest-api/README.md)
- Integration & regression test suite: `cd rest-api && npm test`
- Task 3 docs: [`rest-api/docs/task-3/test-report.md`](rest-api/docs/task-3/test-report.md), [`rest-api/docs/task-3/security-checklist.md`](rest-api/docs/task-3/security-checklist.md)
- Task 4 QA & regression docs: [`rest-api/docs/task-4/test-report.md`](rest-api/docs/task-4/test-report.md), [`rest-api/docs/task-4/accessibility-checklist.md`](rest-api/docs/task-4/accessibility-checklist.md), [`rest-api/docs/task-4/performance-report.md`](rest-api/docs/task-4/performance-report.md), [`rest-api/docs/task-4/security-review.md`](rest-api/docs/task-4/security-review.md), [`rest-api/docs/task-4/regression-report.md`](rest-api/docs/task-4/regression-report.md)

---

## Automated Testing

An automated headless Chrome test runner (`test_runner.js`) is included. It tests all 25 criteria without external dependencies using native Node.js APIs and the Chrome DevTools Protocol (CDP).

To execute the test suite:
```bash
node test_runner.js
```

### Test Suite Coverage:
- [x] Initial JSON fetch and dynamic 5 cards rendering
- [x] Correct card metadata fields (Title, Domain, Mode, Location, Openings, Skills, ID)
- [x] Dynamic generation of domain options in `<select>`
- [x] Search by skill (`SQL`) returning matching cards
- [x] Search by role title (`Security`) returning matching card
- [x] Search by location (`Bengaluru`) returning matching card
- [x] Domain filtering (`Full Stack Development`, `Cyber Security`)
- [x] Combined simultaneous search and domain filtering
- [x] Empty state display upon zero matches and reset button functionality
- [x] Associated `<label>` elements for inputs and controls
- [x] Screen reader `aria-live` status announcements
- [x] Keyboard focus visible rings
- [x] Error state UI rendering and retry button
- [x] Viewport captures at 1280px, 768px, and 360px

---

## Deployment & GitHub Instructions

To complete the final submission requirement (one public repository link or live preview):

### Step 1: Initialize Git and Push to GitHub
```bash
git init
git add .
git commit -m "feat: complete responsive internship board with search, filters, and tests"
git branch -M main
git remote add origin https://github.com/<your-username>/responsive-internship-board.git
git push -u origin main
```

### Step 2: Deploy to GitHub Pages (Free)
1. Go to your repository on GitHub.
2. Navigate to **Settings** > **Pages**.
3. Under **Branch**, select `main` and root directory `/ (root)`.
4. Click **Save**.
5. Your live URL will be active at: `https://<your-username>.github.io/responsive-internship-board/`

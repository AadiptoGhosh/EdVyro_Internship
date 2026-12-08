# Task 4 Accessibility Checklist

| Check | How It Was Checked | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Semantic HTML** | Inspection of `index.html` & `script.js` | Uses `<header>`, `<main>`, `<section>`, `<form role="search">`, `<article>`, `<ul>`/`<li>` | All landmarks and semantic elements present | Pass |
| **Heading Hierarchy** | Inspection of `index.html` & `script.js` | Single `<h1>` in header, `<h2>` for results/cards/modal, `<h3>` for skills/states | Logical `h1 -> h2 -> h3` hierarchy maintained | Pass |
| **Form Labels** | Inspection of `index.html` | Every `<input>` and `<select>` has an explicit `<label for="...">` | `#search-input`, `#domain-filter`, `#applicant-name`, `#applicant-email` all labelled | Pass |
| **Keyboard Navigation & Focus Trap** | Inspection of `script.js` (`trapModalFocus`) | Modal traps `Tab`/`Shift+Tab`, closes on `Escape`, and restores focus to trigger button | Focus trap, `Escape` close, and trigger focus restoration implemented | Pass |
| **Visible Focus Indicators** | Inspection of `style.css` | `:focus-visible` outlines applied to interactive controls | High-contrast `:focus-visible` ring present | Pass |
| **Button & Icon Labels** | Inspection of `index.html` & `script.js` | Icon-only buttons have `aria-label`; decorative SVGs have `aria-hidden="true"` | Close/clear buttons labelled; decorative SVGs hidden | Pass |
| **Accessible Error Messages** | Inspection of `index.html`, `script.js`, and `frontend.test.js` | Field errors use `aria-invalid="true"`, `aria-describedby`, and `role="alert"` | Errors announced via `role="alert"` and linked via `aria-describedby` | Pass |
| **Colour Contrast** | Inspection of `style.css` tokens | WCAG AA contrast for primary `#6d28d9`, text `#0f172a`/`#475569`, error `#b91c1c` on light surfaces | High-contrast palette preserved | Pass |
| **Screen Reader Live Status** | Inspection of `index.html` & `script.js` | `#results-count` uses `role="status"` and `aria-live="polite"` | Live result count announcements intact | Pass |

*Note: Automated Lighthouse accessibility scoring was not run in this environment; checks were performed via source inspection and headless Chrome CDP DOM verification.*

/**
 * Responsive Internship Board - Application Logic
 * Vanilla JavaScript (ES6+)
 * 
 * Features:
 * - Dynamic data fetching from JSON dataset
 * - Automatic dynamic domain filter generation
 * - Simultaneous real-time search & domain filtering
 * - Robust UI states: Loading, Default, Empty, and Error states
 * - Accessible live status updates for screen readers
 */

(function () {
  'use strict';

  // API Configuration (overridable via window.INTERNSHIP_API_BASE_URL or <meta name="api-base-url">)
  const metaApiUrl = document.querySelector('meta[name="api-base-url"]');
  const configuredMetaUrl = metaApiUrl ? metaApiUrl.getAttribute('content').trim() : '';
  const API_BASE_URL = (
    window.INTERNSHIP_API_BASE_URL ||
    configuredMetaUrl ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s'.-]{1,99}$/;

  // State Management
  const state = {
    internships: [],
    isLoading: true,
    error: null,
    searchQuery: '',
    selectedDomain: 'all',
    isSubmitting: false,
    lastTriggerBtn: null
  };

  // DOM Elements
  const searchInput = document.getElementById('search-input');
  const clearSearchBtn = document.getElementById('clear-search-btn');
  const domainFilter = document.getElementById('domain-filter');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const resultsCount = document.getElementById('results-count');
  const activeFilterTags = document.getElementById('active-filter-tags');
  const internshipGrid = document.getElementById('internship-grid');
  const loadingState = document.getElementById('loading-state');
  const errorState = document.getElementById('error-state');
  const errorMessage = document.getElementById('error-message');
  const retryBtn = document.getElementById('retry-btn');
  const emptyState = document.getElementById('empty-state');
  const emptyResetBtn = document.getElementById('empty-reset-btn');
  const applyModal = document.getElementById('apply-modal');
  const applyInternshipSummary = document.getElementById('apply-internship-summary');
  const applyInternshipIdInput = document.getElementById('apply-internship-id');
  const applicationForm = document.getElementById('application-form');
  const applicantNameInput = document.getElementById('applicant-name');
  const applicantEmailInput = document.getElementById('applicant-email');
  const applicantNameError = document.getElementById('applicant-name-error');
  const applicantEmailError = document.getElementById('applicant-email-error');
  const applyFeedback = document.getElementById('apply-feedback');
  const submitApplyBtn = document.getElementById('submit-apply-btn');
  const cancelApplyBtn = document.getElementById('cancel-apply-btn');
  const closeModalBtn = document.getElementById('close-modal-btn');

  /**
   * Escape HTML utility to prevent XSS injection
   * @param {string} str 
   * @returns {string}
   */
  function escapeHTML(str) {
    if (typeof str !== 'string') return String(str ?? '');
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Fetch internship records from the REST API
   */
  async function loadInternships() {
    state.isLoading = true;
    state.error = null;
    updateUIStates();

    try {
      const response = await fetch(`${API_BASE_URL}/api/internships?limit=100`);

      if (!response.ok) {
        throw new Error(`Unable to load internships: Server responded with status ${response.status}`);
      }

      const payload = await response.json();
      const records = payload && Array.isArray(payload.data)
        ? payload.data
        : (payload && Array.isArray(payload.internships) ? payload.internships : null);

      if (!records) {
        throw new Error('Invalid API response format: expected internship records array.');
      }

      state.internships = records;
      state.isLoading = false;

      // Populate domain filter options dynamically
      populateDomainFilter(state.internships);

      // Render cards according to current filters
      render();
    } catch (err) {
      console.error('Error fetching internships:', err);
      state.isLoading = false;
      state.error = 'Unable to connect to the internship API. Please ensure the backend server is running and try again.';
      updateUIStates();
    }
  }

  /**
   * Populate domain dropdown dynamically from dataset records
   * @param {Array} list 
   */
  function populateDomainFilter(list) {
    // Preserve default "All Domains" option
    domainFilter.innerHTML = '<option value="all">All Domains</option>';

    // Extract unique domains and sort alphabetically
    const domains = Array.from(
      new Set(list.map(item => item.domain).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    domains.forEach(domain => {
      const option = document.createElement('option');
      option.value = domain;
      option.textContent = domain;
      domainFilter.appendChild(option);
    });
  }

  /**
   * Filter internships based on current searchQuery and selectedDomain
   * @returns {Array} filtered list
   */
  function getFilteredInternships() {
    const query = state.searchQuery.trim().toLowerCase();
    const domain = state.selectedDomain;

    return state.internships.filter(internship => {
      // 1. Domain Filter matching
      const matchesDomain = (domain === 'all' || internship.domain === domain);

      // 2. Search Query matching (title, domain, location, work mode, skills)
      let matchesSearch = true;
      if (query.length > 0) {
        const titleMatch = (internship.title || '').toLowerCase().includes(query);
        const domainMatch = (internship.domain || '').toLowerCase().includes(query);
        const locationMatch = (internship.location || '').toLowerCase().includes(query);
        const modeMatch = (internship.mode || '').toLowerCase().includes(query);
        const companyMatch = (internship.company || '').toLowerCase().includes(query);
        
        // Skills search: check if any skill includes the query string
        const skillsMatch = Array.isArray(internship.skills) && internship.skills.some(skill =>
          skill.toLowerCase().includes(query)
        );

        matchesSearch = titleMatch || domainMatch || locationMatch || modeMatch || companyMatch || skillsMatch;
      }

      return matchesDomain && matchesSearch;
    });
  }

  /**
   * Update visibility of state containers (Loading, Error, Empty, Content)
   */
  function updateUIStates(matchingCount = 0) {
    if (state.isLoading) {
      loadingState.hidden = false;
      errorState.hidden = true;
      emptyState.hidden = true;
      internshipGrid.hidden = true;
      resultsCount.textContent = 'Loading internships...';
      activeFilterTags.innerHTML = '';
      return;
    }

    loadingState.hidden = true;

    if (state.error) {
      errorState.hidden = false;
      emptyState.hidden = true;
      internshipGrid.hidden = true;
      errorMessage.textContent = state.error;
      resultsCount.textContent = 'Error loading records.';
      activeFilterTags.innerHTML = '';
      return;
    }

    errorState.hidden = true;

    if (matchingCount === 0) {
      emptyState.hidden = false;
      internshipGrid.hidden = true;
    } else {
      emptyState.hidden = true;
      internshipGrid.hidden = false;
    }
  }

  /**
   * Create an accessible HTML card for an internship record
   * @param {Object} item 
   * @returns {string} HTML markup
   */
  function createCardHTML(item) {
    const title = escapeHTML(item.title);
    const domain = escapeHTML(item.domain);
    const mode = escapeHTML(item.mode || 'Flexible');
    const location = escapeHTML(item.location || 'Not specified');
    const openings = item.openings ?? 1;
    const openingsText = openings === 1 ? '1 Opening' : `${openings} Openings`;
    const id = escapeHTML(item.id || 'N/A');
    
    // Normalize mode for CSS class
    const modeClass = mode.toLowerCase().replace(/\s+/g, '-');

    // Optional company name (only if present in dataset)
    const companyHTML = item.company 
      ? `<p class="card-company">${escapeHTML(item.company)}</p>` 
      : '';

    // Skills badges
    const skillsList = Array.isArray(item.skills) && item.skills.length > 0
      ? item.skills.map(skill => `<li><span class="skill-tag">${escapeHTML(skill)}</span></li>`).join('')
      : '<li><span class="skill-tag">General</span></li>';

    const isOpen = item.applications_open !== false;
    const actionButtonHTML = isOpen
      ? `<button
              type="button"
              class="btn btn-primary btn-apply"
              data-apply-id="${id}"
              data-apply-title="${title}"
              aria-label="Apply for ${title} (${id})"
            >
              Apply Now
            </button>`
      : `<button
              type="button"
              class="btn btn-secondary btn-apply"
              disabled
              aria-label="Applications closed for ${title} (${id})"
            >
              Applications Closed
            </button>`;

    return `
      <li class="card-item">
        <article class="card" aria-labelledby="card-title-${id}">
          <div class="card-header">
            <div class="card-badges">
              <span class="badge badge-domain">${domain}</span>
              <span class="badge badge-mode badge-mode-${modeClass}">
                <span aria-hidden="true">&#9679;</span> ${mode}
              </span>
            </div>
            <h2 id="card-title-${id}" class="card-title">${title}</h2>
            ${companyHTML}
          </div>

          <div class="card-meta">
            <div class="meta-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>${location}</span>
            </div>
            <div class="meta-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              <span class="meta-openings-badge">${openingsText}</span>
            </div>
          </div>

          <div class="card-skills">
            <h3 class="skills-title">Required Skills</h3>
            <ul class="skills-list" aria-label="Skills required for ${title}">
              ${skillsList}
            </ul>
          </div>

          <div class="card-footer">
            <span class="card-id" title="Internship Reference ID">Ref: ${id}</span>
            ${actionButtonHTML}
          </div>
        </article>
      </li>
    `;
  }

  /**
   * Render filtered cards and announce status
   */
  function render() {
    const filtered = getFilteredInternships();
    const totalCount = state.internships.length;
    const matchCount = filtered.length;

    updateUIStates(matchCount);

    // Update active filter tags
    renderActiveFilterTags();

    // Screen reader accessible count status
    if (state.searchQuery || state.selectedDomain !== 'all') {
      resultsCount.innerHTML = `Showing <strong>${matchCount}</strong> of <strong>${totalCount}</strong> internships`;
    } else {
      resultsCount.innerHTML = `Showing all <strong>${totalCount}</strong> available internships`;
    }

    if (matchCount > 0) {
      internshipGrid.innerHTML = filtered.map(createCardHTML).join('');
    } else {
      internshipGrid.innerHTML = '';
    }

    // Toggle clear search button visibility
    clearSearchBtn.hidden = state.searchQuery.length === 0;
  }

  /**
   * Render active filter tags in metadata bar
   */
  function renderActiveFilterTags() {
    const tags = [];

    if (state.searchQuery.trim().length > 0) {
      tags.push(`Search: "${escapeHTML(state.searchQuery.trim())}"`);
    }

    if (state.selectedDomain !== 'all') {
      tags.push(`Domain: ${escapeHTML(state.selectedDomain)}`);
    }

    if (tags.length > 0) {
      activeFilterTags.innerHTML = tags
        .map(tag => `<span class="active-tag">${tag}</span>`)
        .join('');
    } else {
      activeFilterTags.innerHTML = '';
    }
  }

  /**
   * Reset all search and filter controls
   */
  function resetFilters() {
    state.searchQuery = '';
    state.selectedDomain = 'all';
    searchInput.value = '';
    domainFilter.value = 'all';
    render();
    searchInput.focus();
  }

  /**
   * Clear form validation errors and feedback banner
   */
  function clearFormMessages() {
    applicantNameError.textContent = '';
    applicantNameError.hidden = true;
    applicantNameInput.removeAttribute('aria-invalid');

    applicantEmailError.textContent = '';
    applicantEmailError.hidden = true;
    applicantEmailInput.removeAttribute('aria-invalid');

    applyFeedback.textContent = '';
    applyFeedback.className = 'form-feedback';
    applyFeedback.hidden = true;
  }

  /**
   * Show form-level feedback message
   */
  function showFormFeedback(type, message) {
    applyFeedback.textContent = message;
    applyFeedback.className = `form-feedback form-feedback-${type}`;
    applyFeedback.hidden = false;
  }

  /**
   * Open the application modal for a specific internship
   */
  function openApplyModal(internshipId, internshipTitle, triggerBtn) {
    state.lastTriggerBtn = triggerBtn || null;
    applyInternshipIdInput.value = internshipId;
    applyInternshipSummary.textContent = `${internshipTitle} (${internshipId})`;
    applicationForm.reset();
    applyInternshipIdInput.value = internshipId;
    clearFormMessages();
    submitApplyBtn.disabled = false;
    submitApplyBtn.textContent = 'Submit Application';
    applyModal.hidden = false;
    document.body.style.overflow = 'hidden';
    applicantNameInput.focus();
  }

  /**
   * Close the application modal
   */
  function closeApplyModal() {
    if (state.isSubmitting) return;
    applyModal.hidden = true;
    document.body.style.overflow = '';
    if (state.lastTriggerBtn && typeof state.lastTriggerBtn.focus === 'function') {
      state.lastTriggerBtn.focus();
    }
    state.lastTriggerBtn = null;
  }

  /**
   * Keep keyboard Tab focus inside the open modal dialog
   */
  function trapModalFocus(event) {
    if (event.key !== 'Tab' || applyModal.hidden) return;
    const focusable = Array.from(
      applyModal.querySelectorAll('button:not([disabled]), input:not([type="hidden"]):not([disabled])')
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /**
   * Validate application form fields on the client side
   */
  function validateApplicationForm() {
    clearFormMessages();
    let isValid = true;

    const nameVal = applicantNameInput.value.trim();
    const emailVal = applicantEmailInput.value.trim();

    if (!nameVal) {
      applicantNameError.textContent = 'Full name is required.';
      applicantNameError.hidden = false;
      applicantNameInput.setAttribute('aria-invalid', 'true');
      isValid = false;
    } else if (nameVal.length < 2 || nameVal.length > 100 || !NAME_REGEX.test(nameVal)) {
      applicantNameError.textContent = 'Enter a valid name (2-100 characters, starting with a letter).';
      applicantNameError.hidden = false;
      applicantNameInput.setAttribute('aria-invalid', 'true');
      isValid = false;
    }

    if (!emailVal) {
      applicantEmailError.textContent = 'Email address is required.';
      applicantEmailError.hidden = false;
      applicantEmailInput.setAttribute('aria-invalid', 'true');
      isValid = false;
    } else if (!EMAIL_REGEX.test(emailVal)) {
      applicantEmailError.textContent = 'Enter a valid email address (e.g., name@example.com).';
      applicantEmailError.hidden = false;
      applicantEmailInput.setAttribute('aria-invalid', 'true');
      isValid = false;
    }

    return {
      isValid,
      applicantName: nameVal,
      applicantEmail: emailVal.toLowerCase()
    };
  }

  /**
   * Handle application form submission with duplicate-submit guard
   */
  async function handleApplicationSubmit(event) {
    event.preventDefault();

    if (state.isSubmitting) {
      return;
    }

    const internshipId = applyInternshipIdInput.value.trim();
    const { isValid, applicantName, applicantEmail } = validateApplicationForm();
    if (!isValid) {
      return;
    }

    state.isSubmitting = true;
    submitApplyBtn.disabled = true;
    submitApplyBtn.textContent = 'Submitting...';
    cancelApplyBtn.disabled = true;

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/internships/${encodeURIComponent(internshipId)}/applications`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            applicant_name: applicantName,
            applicant_email: applicantEmail
          })
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const errMsg =
          (data && data.error && data.error.message) ||
          `Submission failed with status ${response.status}.`;
        showFormFeedback('error', errMsg);
        return;
      }

      showFormFeedback(
        'success',
        `Application submitted successfully for ${applyInternshipSummary.textContent}!`
      );
      applicantNameInput.value = '';
      applicantEmailInput.value = '';
    } catch (err) {
      console.error('Application submission error:', err);
      showFormFeedback(
        'error',
        'Unable to submit application right now. Please check your connection and try again.'
      );
    } finally {
      state.isSubmitting = false;
      submitApplyBtn.disabled = false;
      submitApplyBtn.textContent = 'Submit Application';
      cancelApplyBtn.disabled = false;
    }
  }

  // Event Listeners
  internshipGrid.addEventListener('click', (e) => {
    const applyBtn = e.target.closest('.btn-apply');
    if (!applyBtn) return;
    openApplyModal(
      applyBtn.getAttribute('data-apply-id'),
      applyBtn.getAttribute('data-apply-title'),
      applyBtn
    );
  });

  applicationForm.addEventListener('submit', handleApplicationSubmit);
  closeModalBtn.addEventListener('click', closeApplyModal);
  cancelApplyBtn.addEventListener('click', closeApplyModal);
  applyModal.addEventListener('click', (e) => {
    if (e.target === applyModal) {
      closeApplyModal();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (applyModal.hidden) return;
    if (e.key === 'Escape') {
      closeApplyModal();
    } else if (e.key === 'Tab') {
      trapModalFocus(e);
    }
  });

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    render();
  });

  clearSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    render();
    searchInput.focus();
  });

  domainFilter.addEventListener('change', (e) => {
    state.selectedDomain = e.target.value;
    render();
  });

  resetFiltersBtn.addEventListener('click', resetFilters);
  emptyResetBtn.addEventListener('click', resetFilters);
  retryBtn.addEventListener('click', loadInternships);

  // Initialize application on DOM ready
  document.addEventListener('DOMContentLoaded', loadInternships);
})();

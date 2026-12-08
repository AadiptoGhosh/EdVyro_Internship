const { allQuery, getQuery, runQuery } = require('../database/db');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const VALID_MODES = ['Remote', 'Hybrid', 'On-site'];
const VALID_ID_REGEX = /^[A-Za-z0-9_-]{1,50}$/;
const POSITIVE_INT_REGEX = /^\d+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const APPLICANT_NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s'.-]{1,99}$/;

/**
 * Converts a SQLite internship row into the API JSON shape.
 */
function formatInternshipRow(row) {
  let parsedSkills = [];
  try {
    const raw = JSON.parse(row.skills);
    if (Array.isArray(raw)) {
      parsedSkills = raw;
    }
  } catch {
    parsedSkills = [];
  }

  return {
    id: row.id,
    title: row.title,
    domain: row.domain,
    mode: row.mode,
    location: row.location,
    skills: parsedSkills,
    openings: row.openings,
    duration_weeks: row.duration_weeks,
    applications_open: Boolean(row.applications_open)
  };
}

/**
 * Validates that an internship ID parameter has a safe, non-empty format.
 */
function assertValidIdParam(id) {
  if (typeof id !== 'string' || !VALID_ID_REGEX.test(id)) {
    throw new AppError(
      400,
      'Invalid internship ID. Use 1-50 alphanumeric characters, hyphens, or underscores.'
    );
  }
}

/**
 * Validates a non-empty string field.
 */
function validateRequiredString(value, fieldName, maxLength, errors) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push(`${fieldName} is required and must be a non-empty string.`);
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    errors.push(`${fieldName} must not exceed ${maxLength} characters.`);
    return null;
  }
  return trimmed;
}

/**
 * Validates the skills array field.
 */
function validateSkills(value, errors) {
  if (!Array.isArray(value)) {
    errors.push('skills must be an array of non-empty strings.');
    return null;
  }

  const normalized = [];
  for (let i = 0; i < value.length; i += 1) {
    const skill = value[i];
    if (typeof skill !== 'string' || skill.trim().length === 0) {
      errors.push(`skills[${i}] must be a non-empty string.`);
      return null;
    }
    normalized.push(skill.trim());
  }
  return normalized;
}

/**
 * Validates request payload for both POST (create) and PUT (update).
 */
function validateInternshipPayload(body, { isUpdate = false, paramId = null } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a valid JSON object.');
  }

  const errors = [];
  const validated = {};

  const updatableFields = [
    'title',
    'domain',
    'mode',
    'location',
    'skills',
    'openings',
    'duration_weeks',
    'applications_open'
  ];

  if (isUpdate) {
    const hasAnyField = updatableFields.some((field) => body[field] !== undefined);
    if (!hasAnyField) {
      throw new AppError(
        400,
        'Request body must include at least one valid field to update.'
      );
    }

    if (body.id !== undefined && body.id !== paramId) {
      errors.push('id in request body must match the URL parameter.');
    }
  } else if (body.id !== undefined) {
    if (typeof body.id !== 'string' || !VALID_ID_REGEX.test(body.id)) {
      errors.push(
        'id must be 1-50 characters containing only letters, numbers, hyphens, or underscores.'
      );
    } else {
      validated.id = body.id;
    }
  }

  if (!isUpdate || body.title !== undefined) {
    const title = validateRequiredString(body.title, 'title', 150, errors);
    if (title !== null) validated.title = title;
  }

  if (!isUpdate || body.domain !== undefined) {
    const domain = validateRequiredString(body.domain, 'domain', 100, errors);
    if (domain !== null) validated.domain = domain;
  }

  if (!isUpdate || body.mode !== undefined) {
    if (typeof body.mode !== 'string' || !VALID_MODES.includes(body.mode.trim())) {
      errors.push(`mode must be one of: ${VALID_MODES.join(', ')}.`);
    } else {
      validated.mode = body.mode.trim();
    }
  }

  if (!isUpdate || body.location !== undefined) {
    const location = validateRequiredString(body.location, 'location', 100, errors);
    if (location !== null) validated.location = location;
  }

  if (body.skills !== undefined) {
    const skills = validateSkills(body.skills, errors);
    if (skills !== null) validated.skills = skills;
  } else if (!isUpdate) {
    validated.skills = [];
  }

  if (!isUpdate || body.openings !== undefined) {
    if (typeof body.openings !== 'number' || !Number.isInteger(body.openings) || body.openings < 1) {
      errors.push('openings must be a positive integer (>= 1).');
    } else {
      validated.openings = body.openings;
    }
  }

  if (body.duration_weeks !== undefined) {
    if (body.duration_weeks === null) {
      validated.duration_weeks = null;
    } else if (
      typeof body.duration_weeks !== 'number' ||
      !Number.isInteger(body.duration_weeks) ||
      body.duration_weeks < 1
    ) {
      errors.push('duration_weeks must be a positive integer (>= 1) or null.');
    } else {
      validated.duration_weeks = body.duration_weeks;
    }
  } else if (!isUpdate) {
    validated.duration_weeks = null;
  }

  if (body.applications_open !== undefined) {
    if (typeof body.applications_open === 'boolean') {
      validated.applications_open = body.applications_open ? 1 : 0;
    } else if (body.applications_open === 0 || body.applications_open === 1) {
      validated.applications_open = body.applications_open;
    } else {
      errors.push('applications_open must be a boolean (true/false) or 0/1.');
    }
  } else if (!isUpdate) {
    validated.applications_open = 1;
  }

  if (errors.length > 0) {
    throw new AppError(400, 'Validation failed.', errors);
  }

  return validated;
}

/**
 * Generates the next sequential INT-XXX ID when none is provided on creation.
 */
async function generateNextId() {
  const rows = await allQuery("SELECT id FROM internships WHERE id LIKE 'INT-%'");
  let maxNum = 100;

  for (const row of rows) {
    const match = /^INT-(\d+)$/.exec(row.id);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (num > maxNum) {
        maxNum = num;
      }
    }
  }

  return `INT-${maxNum + 1}`;
}

/**
 * GET /api/internships?page=1&limit=10
 */
async function getAllInternships(req, res, next) {
  try {
    const errors = [];
    let page = 1;
    let limit = 10;

    if (req.query.page !== undefined) {
      if (typeof req.query.page !== 'string' || !POSITIVE_INT_REGEX.test(req.query.page)) {
        errors.push('page must be a positive integer (>= 1).');
      } else {
        page = Number.parseInt(req.query.page, 10);
        if (page < 1) {
          errors.push('page must be a positive integer (>= 1).');
        }
      }
    }

    if (req.query.limit !== undefined) {
      if (typeof req.query.limit !== 'string' || !POSITIVE_INT_REGEX.test(req.query.limit)) {
        errors.push('limit must be a positive integer between 1 and 100.');
      } else {
        limit = Number.parseInt(req.query.limit, 10);
        if (limit < 1 || limit > 100) {
          errors.push('limit must be a positive integer between 1 and 100.');
        }
      }
    }

    if (errors.length > 0) {
      throw new AppError(400, 'Invalid pagination parameters.', errors);
    }

    const countRow = await getQuery('SELECT COUNT(*) AS total FROM internships');
    const totalRecords = countRow ? countRow.total : 0;
    const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / limit);
    const offset = (page - 1) * limit;

    const rows = await allQuery(
      `SELECT id, title, domain, mode, location, skills, openings, duration_weeks, applications_open
       FROM internships
       ORDER BY id ASC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    return res.status(200).json({
      success: true,
      data: rows.map(formatInternshipRow),
      pagination: {
        total_records: totalRecords,
        current_page: page,
        limit,
        total_pages: totalPages
      }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/internships/:id
 */
async function getInternshipById(req, res, next) {
  try {
    assertValidIdParam(req.params.id);

    const row = await getQuery(
      `SELECT id, title, domain, mode, location, skills, openings, duration_weeks, applications_open
       FROM internships
       WHERE id = ?`,
      [req.params.id]
    );

    if (!row) {
      throw new AppError(404, `Internship with ID '${req.params.id}' was not found.`);
    }

    return res.status(200).json({
      success: true,
      data: formatInternshipRow(row)
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/internships
 */
async function createInternship(req, res, next) {
  try {
    const validated = validateInternshipPayload(req.body, { isUpdate: false });
    const id = validated.id || (await generateNextId());

    const existing = await getQuery('SELECT id FROM internships WHERE id = ?', [id]);
    if (existing) {
      throw new AppError(400, `An internship with ID '${id}' already exists.`);
    }

    await runQuery(
      `INSERT INTO internships (id, title, domain, mode, location, skills, openings, duration_weeks, applications_open)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        validated.title,
        validated.domain,
        validated.mode,
        validated.location,
        JSON.stringify(validated.skills),
        validated.openings,
        validated.duration_weeks,
        validated.applications_open
      ]
    );

    const createdRow = await getQuery(
      `SELECT id, title, domain, mode, location, skills, openings, duration_weeks, applications_open
       FROM internships
       WHERE id = ?`,
      [id]
    );

    return res.status(201).json({
      success: true,
      message: 'Internship created successfully.',
      data: formatInternshipRow(createdRow)
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/internships/:id
 */
async function updateInternship(req, res, next) {
  try {
    assertValidIdParam(req.params.id);

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw new AppError(400, 'Request body must be a valid JSON object.');
    }

    const existing = await getQuery(
      `SELECT id, title, domain, mode, location, skills, openings, duration_weeks, applications_open
       FROM internships
       WHERE id = ?`,
      [req.params.id]
    );

    if (!existing) {
      throw new AppError(404, `Internship with ID '${req.params.id}' was not found.`);
    }

    const validated = validateInternshipPayload(req.body, {
      isUpdate: true,
      paramId: req.params.id
    });

    const updatedTitle = validated.title ?? existing.title;
    const updatedDomain = validated.domain ?? existing.domain;
    const updatedMode = validated.mode ?? existing.mode;
    const updatedLocation = validated.location ?? existing.location;
    const updatedSkills =
      validated.skills !== undefined ? JSON.stringify(validated.skills) : existing.skills;
    const updatedOpenings = validated.openings ?? existing.openings;
    const updatedDurationWeeks =
      validated.duration_weeks !== undefined
        ? validated.duration_weeks
        : existing.duration_weeks;
    const updatedApplicationsOpen =
      validated.applications_open !== undefined
        ? validated.applications_open
        : existing.applications_open;

    await runQuery(
      `UPDATE internships
       SET title = ?, domain = ?, mode = ?, location = ?, skills = ?, openings = ?, duration_weeks = ?, applications_open = ?
       WHERE id = ?`,
      [
        updatedTitle,
        updatedDomain,
        updatedMode,
        updatedLocation,
        updatedSkills,
        updatedOpenings,
        updatedDurationWeeks,
        updatedApplicationsOpen,
        req.params.id
      ]
    );

    const updatedRow = await getQuery(
      `SELECT id, title, domain, mode, location, skills, openings, duration_weeks, applications_open
       FROM internships
       WHERE id = ?`,
      [req.params.id]
    );

    return res.status(200).json({
      success: true,
      message: 'Internship updated successfully.',
      data: formatInternshipRow(updatedRow)
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/internships/:id
 */
async function deleteInternship(req, res, next) {
  try {
    assertValidIdParam(req.params.id);

    const result = await runQuery('DELETE FROM internships WHERE id = ?', [req.params.id]);

    if (result.changes === 0) {
      throw new AppError(404, `Internship with ID '${req.params.id}' was not found.`);
    }

    return res.status(200).json({
      success: true,
      message: 'Internship deleted successfully.',
      data: { id: req.params.id }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Validates request body for POST /api/internships/:id/applications.
 */
function validateApplicationPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a valid JSON object.');
  }

  const errors = [];
  let applicantName = null;
  let applicantEmail = null;

  if (typeof body.applicant_name !== 'string' || body.applicant_name.trim().length === 0) {
    errors.push('applicant_name is required and must be a non-empty string.');
  } else {
    const trimmedName = body.applicant_name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100 || !APPLICANT_NAME_REGEX.test(trimmedName)) {
      errors.push(
        'applicant_name must be 2-100 characters and start with a letter (letters, spaces, hyphens, apostrophes, or periods only).'
      );
    } else {
      applicantName = trimmedName;
    }
  }

  if (typeof body.applicant_email !== 'string' || body.applicant_email.trim().length === 0) {
    errors.push('applicant_email is required and must be a non-empty string.');
  } else {
    const normalizedEmail = body.applicant_email.trim().toLowerCase();
    if (normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
      errors.push('applicant_email must be a valid email address.');
    } else {
      applicantEmail = normalizedEmail;
    }
  }

  if (errors.length > 0) {
    throw new AppError(400, 'Application validation failed.', errors);
  }

  return { applicantName, applicantEmail };
}

/**
 * POST /api/internships/:id/applications
 */
async function submitApplication(req, res, next) {
  try {
    assertValidIdParam(req.params.id);

    const { applicantName, applicantEmail } = validateApplicationPayload(req.body);

    const internship = await getQuery(
      'SELECT id, title, applications_open FROM internships WHERE id = ?',
      [req.params.id]
    );

    if (!internship) {
      throw new AppError(404, `Internship with ID '${req.params.id}' was not found.`);
    }

    if (!internship.applications_open) {
      throw new AppError(400, `Applications are currently closed for internship '${req.params.id}'.`);
    }

    let insertResult;
    try {
      insertResult = await runQuery(
        `INSERT INTO applications (internship_id, applicant_name, applicant_email)
         VALUES (?, ?, ?)`,
        [req.params.id, applicantName, applicantEmail]
      );
    } catch (dbErr) {
      if (dbErr && dbErr.code === 'SQLITE_CONSTRAINT' && /UNIQUE/i.test(dbErr.message)) {
        throw new AppError(
          409,
          'An application with this email has already been submitted for this internship.'
        );
      }
      throw dbErr;
    }

    const createdApplication = await getQuery(
      `SELECT id, internship_id, applicant_name, applicant_email, created_at
       FROM applications
       WHERE id = ?`,
      [insertResult.lastID]
    );

    logger.info('Application submitted', {
      applicationId: createdApplication.id,
      internshipId: req.params.id
    });

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      data: createdApplication
    });
  } catch (err) {
    logger.warn('Application submission failed', {
      internshipId: req.params.id,
      statusCode: err && err.statusCode ? err.statusCode : 500
    });
    return next(err);
  }
}

module.exports = {
  getAllInternships,
  getInternshipById,
  createInternship,
  updateInternship,
  deleteInternship,
  submitApplication
};

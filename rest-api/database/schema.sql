-- SQLite schema for the Internship Board REST API
-- Based on EdVyro internship-board-sample.sql and minimally extended
-- to store all fields from the API seed dataset (location, skills, openings).

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS internships (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    domain TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('Remote', 'Hybrid', 'On-site')),
    location TEXT NOT NULL,
    skills TEXT NOT NULL DEFAULT '[]',
    openings INTEGER NOT NULL DEFAULT 1 CHECK (openings > 0),
    duration_weeks INTEGER CHECK (duration_weeks IS NULL OR duration_weeks > 0),
    applications_open INTEGER NOT NULL DEFAULT 1 CHECK (applications_open IN (0, 1))
);

CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    internship_id TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    applicant_email TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (internship_id, applicant_email),
    FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE
);

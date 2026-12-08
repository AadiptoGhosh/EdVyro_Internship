const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const logger = require('../utils/logger');

const DEFAULT_DB_PATH = path.resolve(__dirname, '../../database/internships.db');
const SCHEMA_PATH = path.resolve(__dirname, '../../database/schema.sql');
const LOCAL_SEED_DATA_PATH = path.resolve(__dirname, '../../data/internships.json');
const ROOT_SEED_DATA_PATH = path.resolve(__dirname, '../../../data/internships.json');
const SEED_DATA_PATH = fs.existsSync(LOCAL_SEED_DATA_PATH)
  ? LOCAL_SEED_DATA_PATH
  : ROOT_SEED_DATA_PATH;

let dbInstance = null;

/**
 * Resolves the SQLite database file path from environment or default location.
 */
function getDbPath() {
  if (process.env.DB_PATH) {
    return path.resolve(process.cwd(), process.env.DB_PATH);
  }
  return DEFAULT_DB_PATH;
}

/**
 * Opens (or returns the existing) SQLite database connection with foreign keys enabled.
 */
function getConnection() {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }

  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        return reject(err);
      }

      db.run('PRAGMA foreign_keys = ON', (pragmaErr) => {
        if (pragmaErr) {
          return reject(pragmaErr);
        }
        dbInstance = db;
        logger.info('SQLite database connected', { path: path.basename(dbPath) });
        return resolve(dbInstance);
      });
    });
  });
}

/**
 * Runs an INSERT, UPDATE, or DELETE statement using parameterised values.
 */
async function runQuery(sql, params = []) {
  const db = await getConnection();
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) {
        return reject(err);
      }
      return resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

/**
 * Fetches a single row using parameterised values.
 */
async function getQuery(sql, params = []) {
  const db = await getConnection();
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        return reject(err);
      }
      return resolve(row);
    });
  });
}

/**
 * Fetches all matching rows using parameterised values.
 */
async function allQuery(sql, params = []) {
  const db = await getConnection();
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        return reject(err);
      }
      return resolve(rows);
    });
  });
}

/**
 * Executes raw SQL statements (used for schema creation).
 */
async function execSql(sql) {
  const db = await getConnection();
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) {
        return reject(err);
      }
      return resolve();
    });
  });
}

/**
 * Initializes the schema and seeds the supplied internship records once on fresh setup.
 */
async function initializeDatabase() {
  await getConnection();

  const existingTable = await getQuery(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'internships'"
  );
  const isFreshDatabase = !existingTable;

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  await execSql(schemaSql);

  if (isFreshDatabase) {
    const rawSeed = fs.readFileSync(SEED_DATA_PATH, 'utf8');
    const parsed = JSON.parse(rawSeed);
    const seedInternships = Array.isArray(parsed.internships) ? parsed.internships : [];

    await execSql('BEGIN TRANSACTION');
    try {
      for (const item of seedInternships) {
        await runQuery(
          `INSERT INTO internships (id, title, domain, mode, location, skills, openings, duration_weeks, applications_open)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.id,
            item.title,
            item.domain,
            item.mode,
            item.location,
            JSON.stringify(Array.isArray(item.skills) ? item.skills : []),
            item.openings,
            item.duration_weeks ?? null,
            item.applications_open === undefined ? 1 : item.applications_open ? 1 : 0
          ]
        );
      }
      await execSql('COMMIT');
      logger.info('Database schema initialized and seed data loaded', {
        seededRecords: seedInternships.length
      });
    } catch (err) {
      await execSql('ROLLBACK');
      throw err;
    }
  }
}

/**
 * Closes the active SQLite connection gracefully.
 */
function closeDatabase() {
  if (!dbInstance) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    dbInstance.close((err) => {
      if (err) {
        return reject(err);
      }
      dbInstance = null;
      logger.info('SQLite database connection closed');
      return resolve();
    });
  });
}

// Allow running `node src/database/db.js` directly to initialize/verify the database
if (require.main === module) {
  require('dotenv').config();
  initializeDatabase()
    .then(() => getQuery('SELECT COUNT(*) AS count FROM internships'))
    .then((row) => {
      console.log(`Database ready at ${getDbPath()} (${row.count} internship records).`);
      return closeDatabase();
    })
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}

module.exports = {
  runQuery,
  getQuery,
  allQuery,
  initializeDatabase,
  closeDatabase
};

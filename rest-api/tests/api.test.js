const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const tempDbPath = path.join(os.tmpdir(), `edvyro-api-test-${Date.now()}.db`);
process.env.DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.APPLICATION_RATE_LIMIT_MAX = '10';
process.env.API_RATE_LIMIT_MAX = '100';

const { app } = require('../src/server');
const { initializeDatabase, closeDatabase, getQuery } = require('../src/database/db');

let server;
let baseUrl;

test.before(async () => {
  await initializeDatabase();
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeDatabase();
  if (fs.existsSync(tempDbPath)) {
    fs.unlinkSync(tempDbPath);
  }
});

test('1. Security headers (Helmet) are present and X-Powered-By is hidden', async () => {
  const res = await fetch(`${baseUrl}/api/internships`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.ok(res.headers.get('content-security-policy'));
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('1b. GET /api/health and /api/ready return 200, X-Request-Id, and confirm DB connectivity', async () => {
  for (const endpoint of ['/api/health', '/api/ready']) {
    const res = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get('x-request-id'));
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.status, 'healthy');
    assert.equal(body.server, 'up');
    assert.equal(body.database, 'connected');
    assert.ok(body.timestamp);
  }
});

test('2. GET /api/internships returns seeded internship records', async () => {
  const res = await fetch(`${baseUrl}/api/internships?limit=10`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.ok(Array.isArray(body.data));
  assert.equal(body.data.length, 5);
});

test('3. Valid application submission succeeds (201) and persists in SQLite', async () => {
  const res = await fetch(`${baseUrl}/api/internships/INT-101/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicant_name: 'Priya Sharma',
      applicant_email: 'Priya.Sharma@example.com'
    })
  });

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.internship_id, 'INT-101');
  assert.equal(body.data.applicant_name, 'Priya Sharma');
  assert.equal(body.data.applicant_email, 'priya.sharma@example.com');

  const row = await getQuery(
    'SELECT internship_id, applicant_name, applicant_email FROM applications WHERE id = ?',
    [body.data.id]
  );
  assert.ok(row);
  assert.equal(row.internship_id, 'INT-101');
  assert.equal(row.applicant_email, 'priya.sharma@example.com');
});

test('4. Duplicate application returns HTTP 409 Conflict', async () => {
  const res = await fetch(`${baseUrl}/api/internships/INT-101/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicant_name: 'Priya Sharma',
      applicant_email: 'priya.sharma@example.com'
    })
  });

  assert.equal(res.status, 409);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.match(body.error.message, /already been submitted/i);
});

test('5. Missing applicant name returns HTTP 400', async () => {
  const res = await fetch(`${baseUrl}/api/internships/INT-101/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicant_email: 'missing.name@example.com'
    })
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('6. Invalid email returns HTTP 400', async () => {
  const res = await fetch(`${baseUrl}/api/internships/INT-101/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicant_name: 'Rohan Verma',
      applicant_email: 'not-a-valid-email'
    })
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('7. Invalid internship ID returns HTTP 400', async () => {
  const res = await fetch(`${baseUrl}/api/internships/bad$id!/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicant_name: 'Rohan Verma',
      applicant_email: 'rohan@example.com'
    })
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('8. Nonexistent internship returns HTTP 404', async () => {
  const res = await fetch(`${baseUrl}/api/internships/INT-9999/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicant_name: 'Rohan Verma',
      applicant_email: 'rohan@example.com'
    })
  });

  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('9. Parameterized SQL queries safely handle SQL injection-like input', async () => {
  const res = await fetch(`${baseUrl}/api/internships/INT-102/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicant_name: "O'Reilly",
      applicant_email: 'safe.test@example.com'
    })
  });
  assert.equal(res.status, 201);

  const countRow = await getQuery('SELECT COUNT(*) AS count FROM internships');
  assert.equal(countRow.count, 5);
});

test('10. Excessive requests to application endpoint trigger HTTP 429 rate limiting', async () => {
  let got429 = false;
  for (let i = 0; i < 15; i += 1) {
    const res = await fetch(`${baseUrl}/api/internships/INT-103/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_name: 'Rate Limit Tester',
        applicant_email: `ratelimit${i}@example.com`
      })
    });
    if (res.status === 429) {
      got429 = true;
      const body = await res.json();
      assert.equal(body.success, false);
      assert.match(body.error.message, /too many/i);
      break;
    }
  }
  assert.equal(got429, true);
});

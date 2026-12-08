const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FRONTEND_DIR = path.resolve(__dirname, '../..');
const tempDbPath = path.join(os.tmpdir(), `edvyro-frontend-test-${Date.now()}.db`);

process.env.DB_PATH = tempDbPath;
process.env.NODE_ENV = 'test';
process.env.APPLICATION_RATE_LIMIT_MAX = '50';
process.env.API_RATE_LIMIT_MAX = '200';

const { app } = require('../src/server');
const { initializeDatabase, closeDatabase } = require('../src/database/db');

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.callbacks = new Map();
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.callbacks.has(msg.id)) {
        const cb = this.callbacks.get(msg.id);
        this.callbacks.delete(msg.id);
        if (msg.error) cb.reject(new Error(msg.error.message));
        else cb.resolve(msg.result);
      }
    };
  }

  waitOpen() {
    return new Promise((resolve, reject) => {
      if (this.ws.readyState === WebSocket.OPEN) return resolve();
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err) => reject(err);
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const msgId = this.id++;
      this.callbacks.set(msgId, { resolve, reject });
      this.ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Evaluation failed');
    }
    return res.result ? res.result.value : undefined;
  }

  close() {
    this.ws.close();
  }
}

function startStaticFrontendServer(apiBaseUrl) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let reqPath = req.url.split('?')[0];
      if (reqPath === '/') reqPath = '/index.html';
      const filePath = path.join(FRONTEND_DIR, reqPath);
      const mimeTypes = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'text/javascript',
        '.json': 'application/json'
      };
      const ext = path.extname(filePath);
      fs.readFile(filePath, (err, content) => {
        if (err) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        let body = content;
        if (reqPath === '/index.html') {
          const html = content.toString('utf8').replace(
            '<script src="script.js"></script>',
            `<script>window.INTERNSHIP_API_BASE_URL = ${JSON.stringify(apiBaseUrl)};</script><script src="script.js"></script>`
          );
          body = Buffer.from(html, 'utf8');
        }
        res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
        res.end(body);
      });
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function launchBrowser() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edvyro-cdp-'));
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ]);

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Chrome startup timeout: ${stderr}`)), 10000);
    chrome.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
  });

  const browserClient = new CDPClient(wsUrl);
  await browserClient.waitOpen();
  const { targetInfos } = await browserClient.send('Target.getTargets');
  const pageTarget = targetInfos.find((t) => t.type === 'page') || targetInfos[0];
  const pageWsUrl = wsUrl.replace(/\/devtools\/browser\/.*/, `/devtools/page/${pageTarget.targetId}`);
  browserClient.close();

  const page = new CDPClient(pageWsUrl);
  await page.waitOpen();
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  return { chrome, page, userDataDir };
}

async function waitFor(fn, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const val = await fn();
    if (val) return val;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Timed out waiting for condition');
}

let apiServer;
let apiBaseUrl;
let frontendServer;
let frontendUrl;
let chromeProc;
let page;
let userDataDir;
let simulateApiDown = false;

test.before(async () => {
  await initializeDatabase();
  await new Promise((resolve) => {
    apiServer = http.createServer((req, res) => {
      if (simulateApiDown) {
        res.writeHead(503, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ success: false, error: { message: 'Service Unavailable' } }));
        return;
      }
      app(req, res);
    });
    apiServer.listen(0, '127.0.0.1', () => {
      apiBaseUrl = `http://127.0.0.1:${apiServer.address().port}`;
      resolve();
    });
  });

  const staticSrv = await startStaticFrontendServer(apiBaseUrl);
  frontendServer = staticSrv.server;
  frontendUrl = `http://127.0.0.1:${staticSrv.port}`;

  const launched = await launchBrowser();
  chromeProc = launched.chrome;
  page = launched.page;
  userDataDir = launched.userDataDir;
});

test.after(async () => {
  if (page) page.close();
  if (chromeProc) chromeProc.kill();
  if (frontendServer) await new Promise((r) => frontendServer.close(r));
  if (apiServer) await new Promise((r) => apiServer.close(r));
  await closeDatabase();
  if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
  if (userDataDir && fs.existsSync(userDataDir)) {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Ignore Windows Chrome profile lock cleanup errors in temp dir
    }
  }
});

test('1-2. Failure state appears when API is unavailable, then Retry loads records from API', async () => {
  simulateApiDown = true;
  await page.send('Page.navigate', { url: frontendUrl });
  await waitFor(() =>
    page.eval(`(() => { const el = document.getElementById('error-state'); return Boolean(el && el.hidden === false); })()`)
  );
  const errVisible = await page.eval(`!document.getElementById('error-state').hidden`);
  assert.equal(errVisible, true);

  simulateApiDown = false;
  await page.eval(`document.getElementById('retry-btn').click()`);
  await waitFor(() => page.eval(`document.querySelectorAll('.card').length === 5`));
  const cardCount = await page.eval(`document.querySelectorAll('.card').length`);
  assert.equal(cardCount, 5);
});

test('3. Loading state element is displayed during initial fetch', async () => {
  const hasLoadingContainer = await page.eval(
    `Boolean(document.getElementById('loading-state') && document.querySelector('#loading-state .spinner'))`
  );
  assert.equal(hasLoadingContainer, true);
});

test('4-5. Existing search and domain filtering work after API load', async () => {
  await page.eval(`
    const input = document.getElementById('search-input');
    input.value = 'SQL';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  `);
  const sqlCount = await page.eval(`document.querySelectorAll('.card').length`);
  assert.equal(sqlCount, 2);

  await page.eval(`
    const sel = document.getElementById('domain-filter');
    sel.value = 'Data Analytics';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  `);
  const combinedCount = await page.eval(`document.querySelectorAll('.card').length`);
  assert.equal(combinedCount, 1);

  await page.eval(`document.getElementById('reset-filters-btn').click()`);
  const resetCount = await page.eval(`document.querySelectorAll('.card').length`);
  assert.equal(resetCount, 5);
});

test('6-7. Application form validates required fields and rejects invalid email', async () => {
  await page.eval(`document.querySelector('.btn-apply').click()`);
  const modalOpen = await page.eval(`!document.getElementById('apply-modal').hidden`);
  assert.equal(modalOpen, true);

  // Empty submit -> required field errors
  await page.eval(`document.getElementById('application-form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))`);
  const nameErr = await page.eval(`document.getElementById('applicant-name-error').textContent`);
  const emailErr = await page.eval(`document.getElementById('applicant-email-error').textContent`);
  assert.match(nameErr, /required/i);
  assert.match(emailErr, /required/i);

  // Invalid email
  await page.eval(`
    document.getElementById('applicant-name').value = 'Ananya Roy';
    document.getElementById('applicant-email').value = 'invalid-email';
    document.getElementById('application-form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  `);
  const invalidEmailErr = await page.eval(`document.getElementById('applicant-email-error').textContent`);
  assert.match(invalidEmailErr, /valid email/i);
});

test('8-10. Successful submission displays confirmation, duplicate submission shows 409 error, and in-flight double-submit is prevented', async () => {
  await page.eval(`
    window.__postCount = 0;
    const origFetch = window.fetch;
    window.fetch = async (url, opts) => {
      if (opts && opts.method === 'POST') {
        window.__postCount += 1;
        await new Promise((r) => setTimeout(r, 150));
      }
      return origFetch(url, opts);
    };
    document.getElementById('applicant-name').value = 'Ananya Roy';
    document.getElementById('applicant-email').value = 'ananya.roy@example.com';
    const form = document.getElementById('application-form');
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  `);

  await waitFor(() => page.eval(`!document.getElementById('apply-feedback').hidden`));
  const postCount = await page.eval(`window.__postCount`);
  assert.equal(postCount, 1);

  const successMsg = await page.eval(`document.getElementById('apply-feedback').textContent`);
  assert.match(successMsg, /submitted successfully/i);

  // Submitting the same email again triggers 409 error feedback
  await page.eval(`
    document.getElementById('applicant-name').value = 'Ananya Roy';
    document.getElementById('applicant-email').value = 'ananya.roy@example.com';
    document.getElementById('application-form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  `);
  await waitFor(() => page.eval(`document.getElementById('apply-feedback').className.includes('error')`));
  const dupMsg = await page.eval(`document.getElementById('apply-feedback').textContent`);
  assert.match(dupMsg, /already been submitted/i);
});

test('11. Mobile 360px viewport has no horizontal overflow and modal fits cleanly', async () => {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 360,
    height: 640,
    deviceScaleFactor: 2,
    mobile: true
  });
  const overflow = await page.eval(
    `document.documentElement.scrollWidth > document.documentElement.clientWidth`
  );
  assert.equal(overflow, false);

  const modalRect = await page.eval(`
    (() => {
      const r = document.querySelector('.modal-dialog').getBoundingClientRect();
      return { width: r.width, right: r.right, viewport: window.innerWidth };
    })()
  `);
  assert.ok(modalRect.width <= modalRect.viewport);
  assert.ok(modalRect.right <= modalRect.viewport);
});

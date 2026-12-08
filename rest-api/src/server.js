require('dotenv').config();

const crypto = require('crypto');
const express = require('express');
const internshipRoutes = require('./routes/internshipRoutes');
const { initializeDatabase, closeDatabase, getQuery } = require('./database/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const {
  helmetMiddleware,
  corsMiddleware,
  apiLimiter
} = require('./middleware/security');
const logger = require('./utils/logger');

const app = express();
const PORT = Number.parseInt(process.env.PORT, 10) || 3000;

app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.json({ limit: '16kb' }));

app.use((req, res, next) => {
  const requestId = req.get('x-request-id') || crypto.randomUUID();
  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  const start = Date.now();
  res.on('finish', () => {
    logger.info('HTTP request', {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Date.now() - start
    });
  });
  next();
});

app.use('/api', apiLimiter);

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Internship Board REST API is running.',
    endpoints: {
      health: 'GET /api/health',
      ready: 'GET /api/ready',
      list: 'GET /api/internships?page=1&limit=10',
      detail: 'GET /api/internships/:id',
      create: 'POST /api/internships',
      update: 'PUT /api/internships/:id',
      delete: 'DELETE /api/internships/:id',
      apply: 'POST /api/internships/:id/applications'
    }
  });
});

async function handleHealthCheck(req, res) {
  try {
    const dbCheck = await getQuery('SELECT 1 AS ok');
    if (!dbCheck || dbCheck.ok !== 1) {
      throw new Error('Unexpected database health-check result');
    }
    return res.status(200).json({
      success: true,
      status: 'healthy',
      server: 'up',
      database: 'connected',
      uptime_s: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    logger.error('Health check failed', {
      requestId: req.id,
      error: err && err.message ? err.message : 'Unknown'
    });
    return res.status(503).json({
      success: false,
      status: 'unhealthy',
      server: 'up',
      database: 'disconnected',
      timestamp: new Date().toISOString()
    });
  }
}

app.get('/api/health', handleHealthCheck);
app.get('/api/ready', handleHealthCheck);

app.use('/api/internships', internshipRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

let server = null;

async function startServer() {
  try {
    await initializeDatabase();
    server = app.listen(PORT, () => {
      logger.info('Internship REST API started', {
        port: PORT,
        env: process.env.NODE_ENV || 'development'
      });
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err && err.message ? err.message : 'Unknown' });
    process.exit(1);
  }
}

function shutdown(signal) {
  logger.info('Graceful shutdown initiated', { signal });
  if (!server) {
    process.exit(0);
  }

  server.close(async () => {
    try {
      await closeDatabase();
    } catch (err) {
      logger.error('Error closing database', { error: err && err.message ? err.message : 'Unknown' });
    }
    logger.info('Server shutdown complete');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };

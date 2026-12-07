require('dotenv').config();

const express = require('express');
const internshipRoutes = require('./routes/internshipRoutes');
const { initializeDatabase, closeDatabase } = require('./database/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const {
  helmetMiddleware,
  corsMiddleware,
  apiLimiter
} = require('./middleware/security');

const app = express();
const PORT = Number.parseInt(process.env.PORT, 10) || 3000;

app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.json({ limit: '16kb' }));
app.use('/api', apiLimiter);

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Internship Board REST API is running.',
    endpoints: {
      list: 'GET /api/internships?page=1&limit=10',
      detail: 'GET /api/internships/:id',
      create: 'POST /api/internships',
      update: 'PUT /api/internships/:id',
      delete: 'DELETE /api/internships/:id',
      apply: 'POST /api/internships/:id/applications'
    }
  });
});

app.use('/api/internships', internshipRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

let server = null;

async function startServer() {
  try {
    await initializeDatabase();
    server = app.listen(PORT, () => {
      console.log(`Internship REST API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

function shutdown() {
  if (!server) {
    process.exit(0);
  }

  server.close(async () => {
    try {
      await closeDatabase();
    } catch (err) {
      console.error('Error closing database:', err);
    }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };

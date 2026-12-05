/**
 * Custom application error for predictable HTTP status codes and messages.
 */
class AppError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Handles requests to undefined API routes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      message: `Route not found: ${req.method} ${req.originalUrl}`
    }
  });
}

/**
 * Central Express error-handling middleware.
 * Ensures consistent JSON error responses without exposing internal stack traces or DB errors.
 */
function errorHandler(err, req, res, next) {
  // Handle malformed JSON payloads caught by express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Invalid JSON request body.'
      }
    });
  }

  if (err instanceof AppError) {
    const errorBody = { message: err.message };
    if (Array.isArray(err.details) && err.details.length > 0) {
      errorBody.details = err.details;
    }

    return res.status(err.statusCode).json({
      success: false,
      error: errorBody
    });
  }

  console.error('Unhandled server error:', err);

  return res.status(500).json({
    success: false,
    error: {
      message: 'Internal server error.'
    }
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler
};

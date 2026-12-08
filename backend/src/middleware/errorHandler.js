// Global error handler. Express recognises it by its 4 parameters
// (err, req, res, next) and calls it when a route throws or calls next(err).
// It must be registered LAST, after all routes and the 404 handler.
//
// The client only gets { success: false, message } – never the stack trace.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Request body was not valid JSON (thrown by express.json()).
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body",
    });
  }

  const statusCode = err.statusCode || err.status || 500;

  // Full details are logged on the server only, for debugging.
  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error" : err.message,
  });
}

module.exports = errorHandler;

// Global error handler. Express recognises it by its 4 parameters
// (err, req, res, next) and calls it when a route throws or calls next(err).
// It must be registered LAST, after all routes and the 404 handler.
//
// The client only gets { success: false, message } (plus a list of
// validation messages where useful) – never the stack trace.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Request body was not valid JSON (thrown by express.json()).
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body",
    });
  }

  // Mongoose schema validation failed (required, enum, min/max, match...) -> 400
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: `Validation failed: ${errors.join(", ")}`,
      errors,
    });
  }

  // MongoDB duplicate key on a unique field (e.g. email already registered) -> 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      success: false,
      message: `Duplicate value: ${field} already exists`,
    });
  }

  // A value could not be converted to the schema type (e.g. bad ObjectId) -> 400
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path}: ${err.value}`,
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

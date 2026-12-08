// Runs when no route matched the request: 404 Not Found.
// Registered after all routes, but before the global error handler.
function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

module.exports = notFound;

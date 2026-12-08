const jwt = require("jsonwebtoken");

// Protects a route: the request must carry a valid JWT.
// Expected header:  Authorization: Bearer <token>
// On success:       req.user = { id, role } (taken from the verified token only)
// On failure:       401 Unauthorized
function authGuard(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required: no Bearer token provided",
    });
  }

  // Server misconfiguration (missing .env value) is a 500, not the user's fault.
  if (!process.env.JWT_SECRET) {
    return next(new Error("JWT_SECRET is not set in the environment"));
  }

  try {
    // Throws if the signature is wrong or the token has expired.
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // The role comes from the signed token, never from req.body,
    // so a user cannot make themselves a doctor or admin.
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch (error) {
    const message =
      error.name === "TokenExpiredError"
        ? "Authentication failed: token has expired"
        : "Authentication failed: invalid token";
    return res.status(401).json({ success: false, message });
  }
}

module.exports = authGuard;

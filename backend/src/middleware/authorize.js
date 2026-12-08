// Role-based access control. Use AFTER authGuard (it needs req.user).
// Example: router.post("/", authGuard, authorize("patient"), createAppointment)
//
// authorize(...roles) returns a middleware function that only lets the
// listed roles through; any other role gets 403 Forbidden.
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied: requires role ${allowedRoles.join(" or ")}`,
      });
    }

    next();
  };
}

module.exports = authorize;

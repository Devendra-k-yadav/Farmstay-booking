const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    const userRoles = req.user.roles || [];

    const hasRole = allowedRoles.some((allowedRole) => userRoles.includes(allowedRole));

    if (!hasRole) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You do not have the required role",
      });
    }

    next();
  };
};

module.exports = authorizeRole;

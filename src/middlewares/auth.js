const jwt = require("jsonwebtoken");
const { User } = require("../models/user");

const auth = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    const token = authorization && authorization.split(" ")[1];

    if (!token) {
      return res.status(401).json({ success: false, message: "Access denied. No token provided" });
    }

    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    const user = await User.findById(decoded.id).lean();
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    
    user.id = user._id.toString();

    if (user.permissionVersion !== decoded.permissionVersion) {
      return res.status(401).json({
        success: false,
        expired: true,
        message: "Token outdated due to permission change. Please login again.",
      });
    }

    // Safety: ensure sub-role always has permissions array
    const isSubRoleWithoutPermissions = (user.roles.includes("sub-host") || user.roles.includes("sub-admin")) && !Array.isArray(user.permissions);
    if (isSubRoleWithoutPermissions) user.permissions = [];

    req.user = user;
    req.tokenPayload = decoded;

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ success: false, expired: true, message: "Token has expired" });
    }

    return res.status(401).json({ success: false, message: "Invalid token" });
  }
};

module.exports = auth;

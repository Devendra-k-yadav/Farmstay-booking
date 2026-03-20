const _ = require("lodash");
const jwt = require("jsonwebtoken");
const { User } = require("../models/user");
const { Token } = require("../models/token");
const { handleOtpVerification } = require("../utils/otpHandler");

const authenticateUser = async (req, res) => {
  const { email, phone } = req.body;
  const filter = email ? { email } : { phone };

  let user = await User.findOne(filter);
  if (!user) {
    return res.status(404).json({ success: false, message: "Invalid email or phone" });
  }

  const deviceType = req.deviceType;
  const ADMIN_PANEL_ROLES = ["admin", "sub-admin"];

  const hasAdminPanelAccess = user.roles.some((role) =>
    ADMIN_PANEL_ROLES.includes(role)
  );

  if (deviceType === "admin-panel" && !hasAdminPanelAccess) {
    return res.status(403).json({
      success: false,
      message:
        "Access denied. Only administrators and sub-administrators are allowed to log in through the admin panel.",
    });
  }

  // ❌ OTP verification removed (already done in /otp/verify)

  const accessToken = user.generateAccessToken();
  const refreshToken = await user.generateRefreshToken();

  user = _.pick(user.toObject(), [
    "_id",
    "firstName",
    "lastName",
    "email",
    "phone",
    "roles",
    "isHostVerified",
    "dateOfBirth",
    "hostOnboardingStep",
  ]);

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    domain: ".inc1.devtunnels.ms",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(201).json({
    success: true,
    message: "User logged in successfully.",
    data: user,
    accessToken,
    refreshToken 
  });
};

const refreshTokenHandler = async (req, res) => {
  const token =
    req.cookies?.refreshToken ||
    req.headers["x-refresh-token"] ||
    req.body.refreshToken;   // ✅ ADD THIS

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Refresh token is missing.",
    });
  }

  const storedToken = await Token.findOne({ token });

  if (!storedToken) {
    res.clearCookie("refreshToken");
    return res.status(403).json({
      success: false,
      message: "Refresh token is invalid or expired.",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    res.clearCookie("refreshToken");
    return res.status(401).json({
      success: false,
      message: "Invalid refresh token.",
    });
  }

  const user = await User.findById(decoded.id).select(
    "firstName lastName imageUrl email phone roles isHostVerified permissionVersion"
  );

  if (!user) {
    res.clearCookie("refreshToken");
    return res.status(404).json({
      success: false,
      message: "User not found.",
    });
  }

  const accessToken = user.generateAccessToken();

  res.json({
    success: true,
    message: "Access token refreshed successfully.",
    data: user,
    accessToken,
  });
};

const logout = async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ success: false, message: "Refresh token is missing." });
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch (err) {
    res.clearCookie("refreshToken");
    return res.status(401).json({ success: false, message: "Invalid or expired token." });
  }

  const result = await Token.deleteOne({ userId: decoded.id });

  res.clearCookie("refreshToken");

  if (result.deletedCount === 0) {
    return res.status(404).json({ success: false, message: "Session not found or already logged out." });
  }

  res.json({ success: true, message: "Logout successful." });
};


module.exports = {
  authenticateUser,
  refreshToken: refreshTokenHandler,
  logout,
};
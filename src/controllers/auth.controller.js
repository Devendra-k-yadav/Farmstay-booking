const _ = require("lodash");
const jwt = require("jsonwebtoken");
const { User } = require("../models/user");
const { Token } = require("../models/token");
const { Otp } = require("../models/otp");
const { handleOtpVerification } = require("../utils/otpHandler");

const authenticateUser = async (req, res) => {
  const { email, phone, otp } = req.body;
  const filter = email ? { email } : { phone };

  let user = await User.findOne(filter);
  if (!user) return res.status(404).json({ success: false, message: "Invalid email or phone" });

  const result = await handleOtpVerification({ filter, otp });
  if (!result.success) {
    return res.status(result.status).json({ success: false, message: result.message });
  }
  
  const accessToken = user.generateAccessToken();
  const refreshToken = await user.generateRefreshToken();
  
  await Otp.deleteOne(filter);
    
  user = _.pick(user.toObject(), ["_id", "firstName", "lastName", "email", "phone", "roles"]);
  
  res.status(201).json({
    success: true,
    message: "User logged in successfully.",
    data: user,
    accessToken,
    refreshToken,
  });
};

const refreshToken = async (req, res) => {
  const { refreshToken } = req.body;

  const storedToken = await Token.findOne({ token: refreshToken });
  if (!storedToken) {
    return res.status(403).json({ success: false, message: "Refresh token is invalid or expired." });
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: "Invalid refresh token." });
  }

  const user = await User.findById(decoded.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  
  const accessToken = user.generateAccessToken();

  res.status(200).json({
    success: true,
    message: "Access token refreshed successfully.",
    accessToken,
  });
};

const logout = async (req, res) => {
  const { refreshToken } = req.body;

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  const result = await Token.deleteOne({ userId: decoded.id });

  if (result.deletedCount === 0) {
    return res.status(404).json({ message: "Session not found or already logged out" });
  }

  res.status(200).json({ success: true, message: "Logout successful" });
};

module.exports = {
  authenticateUser,
  refreshToken,
  logout,
};
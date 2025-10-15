const pug = require("pug");
const _ = require("lodash");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User } = require("../models/user");
// const { sendMail } = require("../services/mailService");
// const { Token } = require("../models/token");

const authenticateUser = async (req, res) => {
  const { email, password } = req.body;
  
  let user = await User.findOne({ email });
  if (!user) return res.status(404).json({ success: false, message: "Invalid email or password" });

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) return res.status(404).json({ success: false, message: "Invalid email or password" });

  const accessToken = user.generateAccessToken();
  const refreshToken = await user.generateRefreshToken();

  user = _.omit(user.toObject(), ["password", "__v"])

  res.json({
    success: true,
    message: "Login successful.",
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
    return res.status(401).json({ success: false, message: "Invalid or expired refresh token." });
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

const forgotPassword = async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  
  if (isNaN(user.passwordTokenVersion)) {
    user.passwordTokenVersion = 0;
    await user.save();
  }

  const token = jwt.sign({ id: user._id, purpose: "reset-password", version: user.passwordTokenVersion }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: "1h" });

  const resetPasswordLink = `${process.env.FRONTEND_URL}/auth/reset-password?email=${email}&token=${token}`;

  // TODO: Send link via email
  console.log("Reset Link:", resetPasswordLink);

  const compiledFunction = pug.compileFile("./src/templates/reset-password-email.pug");
  const html = compiledFunction({ resetPasswordLink, userName: user.name });

  const mailOptions = {
    from: `Cloud Nxt Gen <${process.env.AUTH_EMAIL}>`,
    to: email,
    subject: "Reset Your Cloud Nxt Gen Password",
    html,
  };

  await sendMail(mailOptions);

  res.json({ success: true, message: "Password reset link sent successfully." });
};

const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  let decoded;
  
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError)
      return res.status(401).json({ success: false, message: "Link expired. Please request a new one." });

    return res.status(400).json({ success: false, message: "Invalid token." });
  }

  if (decoded.purpose !== "reset-password") {
    return res.status(400).json({ success: false, message: "Invalid token purpose." });
  }

  const user = await User.findById(decoded.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });

  if (decoded.version !== user.passwordTokenVersion) {
    return res.status(400).json({ success: false, message: "Token already used." });
  }
  
  user.password = await bcrypt.hash(newPassword, 10);
  user.passwordTokenVersion += 1;
  await user.save();

  res.json({ success: true, message: "Password reset successful." });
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

  res.sendStatus(204);
};

module.exports = {
  authenticateUser,
  refreshToken,
  forgotPassword,
  resetPassword,
  logout,
};
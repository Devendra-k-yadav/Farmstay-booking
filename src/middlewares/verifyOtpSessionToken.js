const jwt = require("jsonwebtoken");

const verifyOtpSessionToken = (req, res, next) => {
  const token = req.query.sessionToken;

  if (!token) {
    return res.status(401).json({ success: false, message: "Session token is required" });
  }

  try {
    const payload = jwt.verify(token, process.env.OTP_SESSION_SECRET);

    req.otpSession = payload;

    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired session token" });
  }
};

module.exports = verifyOtpSessionToken;

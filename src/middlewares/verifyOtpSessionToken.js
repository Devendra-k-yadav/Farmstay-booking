const jwt = require("jsonwebtoken");

const verifyOtpSessionToken = (req, res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization && authorization.split(" ")[1];

  if (!token) {
    return res.status(401).json({ success: false, message: "Authorization token missing or malformed" });
  }

  try {
    const payload = jwt.verify(token, process.env.OTP_SESSION_SECRET);

    if (payload.purpose !== "register") {
      return res.status(403).json({ success: false, message: "Invalid token purpose" });
    }

    req.otpSession = payload;

    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired session token" });
  }
};

module.exports = verifyOtpSessionToken;

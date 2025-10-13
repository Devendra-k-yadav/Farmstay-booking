const jwt = require("jsonwebtoken");

const auth = async (req, res, next) => {
  const token = req.headers["cookies"] ?? req.cookies.token;
 
  if (!token) return res.status(401).json({ success: false, message: "Access denied. No token Provided" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_PRIVATE_KEY);
    req.user = decoded;

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError)
      return res.status(401).json({ success: false, expired: true, message: "Token has expired" });

    res.status(400).json({ success: false, message: "Invalid token" });
  }
}

module.exports = auth;

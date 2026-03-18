const verifyHeaders = (req, res, next) => {
  if (req.method === "OPTIONS") return next();
  
  const excludedPaths = [];

  if (excludedPaths.includes(req.path)) return next();

  const apiKey = req.headers["x-api-key"];
  const deviceType = (req.headers["device-type"] || "").toLowerCase();

  const VALID_API_KEY = process.env.X_API_KEY;

  const ALLOWED_DEVICE_TYPES = [
    "web",
    "mobile",
    "android",
    "ios",
    "admin-panel",
  ];

  if (!apiKey || apiKey !== VALID_API_KEY) {
    return res.status(403).json({ message: "Invalid or missing API key" });
  }

  if (!deviceType || !ALLOWED_DEVICE_TYPES.includes(deviceType)) {
    return res.status(400).json({ message: "Invalid or missing device type" });
  }

  req.deviceType = deviceType;

  next();
};

module.exports = verifyHeaders;

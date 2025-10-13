const { MulterError } = require("multer");

const error = (err, req, res, next) => {
  console.log(err);

  if (err instanceof SyntaxError && err.status === 400 && "body" in err)
    return res.status(400).json({ success: false, message: "Invalid JSON format in request body" });

  if (err instanceof MulterError) {
    if (err.code === "LIMIT_UNEXPECTED_FILE")
      return res.status(400).json({ success: false, message: "file must be an image" });

    if (err.code === "LIMIT_FILE_SIZE")
      return res.status(400).json({ success: false, message: "file is too large" });

    if (err.code === "LIMIT_FILE_COUNT")
      return res.status(400).json({ success: false, message: "file limit reached" });
  }

  return res.status(500).json({ success: false, message: "Internal server error" });
}

module.exports = error;

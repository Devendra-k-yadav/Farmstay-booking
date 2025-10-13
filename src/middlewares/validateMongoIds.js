const mongoose = require("mongoose");

function validateMongoIds(field = "ids") {
  return (req, res, next) => {
    let ids = req.body?.[field] || req.query?.[field];

    // Convert comma-separated string → array
    if (typeof ids === "string") {
      ids = ids.split(",").map((id) => id.trim());
    }

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: `${field} must be a non-empty array of Mongo IDs.`,
      });
    }

    // Validate IDs
    const invalidIds = ids.filter((id) => !mongoose.isValidObjectId(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid mongo ids: ${invalidIds.join(", ")}`,
      });
    }

    req.validIds = ids;
    next();
  };
}

module.exports = validateMongoIds;

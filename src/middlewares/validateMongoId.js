const mongoose = require("mongoose");

function validateMongoId(param = "id") {
  return (req, res, next) => {
    const isValidId = mongoose.isValidObjectId(req.params[param]);

    if (!isValidId) return res.status(400).json({ success: false, message: "Invalid mongo id." });

    next();
  };
}

module.exports = validateMongoId;

const mongoose = require("mongoose");

const validateMongodId = (id) => {
  const isValid = mongoose.isValidObjectId(id);
  
  if (!isValid) return { success: false, message: "Invalid mongo id." };
};

module.exports = { validateMongodId };

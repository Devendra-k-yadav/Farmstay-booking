const mongoose = require("mongoose");

const connectDb = async () => {
  try {
    const db = process.env.MONGO_URI;
    await mongoose.connect(db);
    
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.log(error);
  }
};

module.exports = connectDb;
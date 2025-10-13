const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      minlength: 3,
      maxlength: 50,
      required: true,
    },
    email: {
      type: String,
      minlength: 6,
      maxlength: 254,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      minlength: 10,
      maxlength: 10,
      unique: true,
      sparse: true,
    },
    password: {
      type: String,
      minlength: 5,
      maxlength: 1024,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Prefer not to say"],
      default: "Prefer not to say",
    },
    imageUrl: {
      type: String,
      trim: true,
      match: /^https?:\/\/[^\s]+$/,
      maxlength: 2048,
      default: null,
    },
    imageKey: {
      type: String,
      trim: true,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    role: {
      type: String,
      enum: ["user", "owner", "admin"],
      default: "user",
    },
    passwordTokenVersion: Number,
  },
  { timestamps: true }
);

module.exports.User = mongoose.model("User", userSchema);

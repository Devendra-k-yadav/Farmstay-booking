const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    dateOfBirth: {
      type: Date,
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
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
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
    passwordTokenVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports.User = mongoose.model("User", userSchema);

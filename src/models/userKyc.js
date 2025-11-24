const mongoose = require("mongoose");

const userKycSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    documentType: {
      type: String,
      enum: ["aadhaar", "pan", "passport", "driver_license"],
      required: true,
    },
    documentNumber: {
      type: String,
      required: true,
      trim: true,
    },
    frontImageUrl: {
      type: String,
      required: true,
      trim: true,
      match: /^https?:\/\/[^\s]+$/,
    },
    backImageUrl: {
      type: String,
      trim: true,
      match: /^https?:\/\/[^\s]+$/,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports.UserKYC = mongoose.model("UserKYC", userKycSchema);

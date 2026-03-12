const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const moment = require("moment-timezone");

const otpSchema = new mongoose.Schema(
  {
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
    otp: {
      type: String,
      required: true,
      minlength: 6,
      maxlength: 1024,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    blockedUntil: {
      type: Date,
      default: null,
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    expiredAt: {
      type: Date,
      default: () => moment().add(10, "minutes").toDate(),
    },
  },
  { timestamps: true }
);

otpSchema.methods.generateOtpSessionToken = function () {
  const payload = {
    id: this._id,
    email: this.email,
    phone: this.phone,
  };

  return jwt.sign(payload, process.env.OTP_SESSION_SECRET, {
    expiresIn: "10m",
  });
};

otpSchema.index({ createdAt: 1 }, { expires: "30m" });

module.exports.Otp = mongoose.model("Otp", otpSchema);

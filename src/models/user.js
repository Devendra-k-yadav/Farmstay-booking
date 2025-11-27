const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { Token } = require("./token");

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
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      match: /^https?:\/\/[^\s]+$/,
      maxlength: 2048,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    roles: {
      type: [String],
      enum: ["user", "host", "admin"],
      default: ["user"],
    },
    kycVerified: {
      type: Boolean,
      default: false,
    },
    isHostVerified: {
      type: Boolean,
      default: false,
    },
    hostOnboardingStep: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

userSchema.methods.generateAccessToken = function () {
  const payload = {
    id: this._id,
    roles: this.roles,
  };

  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: "15m",
  });
};

userSchema.methods.generateRefreshToken = async function () {
  const payload = {
    id: this._id,
    roles: this.roles,
  };

  const token = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: "7d",
  });

  await Token.create({ userId: this._id, token });

  return token;
};

module.exports.User = mongoose.model("User", userSchema);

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
      enum: ["user", "host", "sub-host", "admin", "sub-admin"],
      default: ["user"],
    },

    // Permission keys (only for sub-host & sub-admin)
    permissions: {
      type: [String],
      default: [],
    },

    // To identify if the user is sub-admin or sub-host
    isSubRole: {
      type: Boolean,
      default: false,
    },

    // If sub-role, who created them (admin/host)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // KYC for becoming host
    kycVerified: {
      type: Boolean,
      default: false,
    },

    // After admin approves host onboarding
    isHostVerified: {
      type: Boolean,
      default: false,
    },

    // Track onboarding progress
    hostOnboardingStep: {
      type: Number,
      default: 0,
    },

    permissionVersion: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

userSchema.methods.generateAccessToken = function () {
  payload = {
    id: this._id,
    roles: this.roles,
    isSubRole: this.isSubRole,
    permissionVersion: this.permissionVersion,
  };

  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: "15m",
  });
};

userSchema.methods.generateRefreshToken = async function () {
  payload = {
    id: this._id,
    roles: this.roles,
    isSubRole: this.isSubRole,
    permissionVersion: this.permissionVersion,
  };

  const token = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: "7d",
  });

  await Token.create({ userId: this._id, token });

  return token;
};

module.exports.User = mongoose.model("User", userSchema);

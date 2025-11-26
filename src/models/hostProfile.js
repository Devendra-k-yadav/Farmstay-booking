const mongoose = require("mongoose");

const hostProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: true,
      index: true,
    },

    // Address
    address: {
      line1: {
        type: String,
        trim: true,
        minlength: 3,
        maxlength: 200,
      },
      line2: {
        type: String,
        trim: true,
        maxlength: 200,
      },
      city: {
        type: String,
        trim: true,
        minlength: 2,
        maxlength: 100,
      },
      state: {
        type: String,
        trim: true,
        minlength: 2,
        maxlength: 100,
      },
      country: {
        type: String,
        trim: true,
        minlength: 2,
        maxlength: 100,
      },
      zipCode: {
        type: String,
        trim: true,
        minlength: 3,
        maxlength: 15,
      },
    },

    // Bank Details
    bankDetails: {
      accountHolderName: {
        type: String,
        trim: true,
        minlength: 3,
        maxlength: 150,
      },
      accountNumber: {
        type: String,
        trim: true,
        minlength: 5,
        maxlength: 30,
        match: /^[0-9]{5,30}$/, // only numbers
      },
      ifscCode: {
        type: String,
        trim: true,
        minlength: 4,
        maxlength: 20,
        match: /^[A-Z]{4}0[A-Z0-9]{6}$/i, // stricter but optional
      },
      bankName: {
        type: String,
        trim: true,
        minlength: 2,
        maxlength: 100,
      },
    },

    // Host Description
    aboutHost: {
      type: String,
      trim: true,
      minlength: 10,
      maxlength: 1500,
    },

    // Verification status
    verificationStatus: {
      type: String,
      enum: ["not_required", "completed"],
      default: "not_required",
    },
  },
  { timestamps: true }
);

module.exports.HostProfile = mongoose.model("HostProfile", hostProfileSchema);

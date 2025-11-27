const mongoose = require("mongoose");

const hostAccountSchema = new mongoose.Schema(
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
        required: true,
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
        required: true,
        minlength: 2,
        maxlength: 100,
      },
      state: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100,
      },
      country: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100,
      },
      zipCode: {
        type: String,
        required: true,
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
        required: true,
        minlength: 3,
        maxlength: 150,
      },
      accountNumber: {
        type: String,
        trim: true,
        required: true,
        minlength: 5,
        maxlength: 30,
        match: /^[0-9]{5,30}$/, // only numbers
      },
      ifscCode: {
        type: String,
        trim: true,
        required: true,
        minlength: 4,
        maxlength: 20,
        match: /^[A-Z]{4}0[A-Z0-9]{6}$/i, // stricter but optional
      },
      bankName: {
        type: String,
        trim: true,
        required: true,
        minlength: 2,
        maxlength: 100,
      },
    },

    // Host Description
    aboutHost: {
      type: String,
      trim: true,
      required: true,
      minlength: 10,
      maxlength: 1500,
    },

    verificationStatus: {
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

module.exports.HostAccount = mongoose.model("HostAccount", hostAccountSchema);

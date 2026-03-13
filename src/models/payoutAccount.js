const mongoose = require("mongoose");
 
const payoutAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: true,
      index: true,
    },
 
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
        match: /^[0-9]{5,30}$/,
      },
 
      ifscCode: {
        type: String,
        trim: true,
        required: true,
        minlength: 4,
        maxlength: 20,
        match: /^[A-Z]{4}0[A-Z0-9]{6}$/i,
      },
 
      bankName: {
        type: String,
        trim: true,
        required: true,
        minlength: 2,
        maxlength: 100,
      },
    },
 
    verificationProvider: {
      type: String,
      trim: true,
      enum: ["signzy","zoop", "hyperverge", "idfy", "karza", "manual"],
    },
 
    verificationResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
 
    status: {
      type: String,
      enum: [
        "pending",
        "verifying",
        "approved",
        "rejected",
        "review_required",
      ],
      default: "pending",
      index: true,
    },
 
    rejectionReason: {
      type: String,
      trim: true,
    },
 
    verifiedAt: {
      type: Date,
    },
 
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);
 
module.exports.PayoutAccount = mongoose.model(
  "PayoutAccount",
  payoutAccountSchema
);
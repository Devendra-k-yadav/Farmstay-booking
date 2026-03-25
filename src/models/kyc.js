const mongoose = require("mongoose");
 
const userKycSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    fullName: {
  type: String,
  required: true,
  trim: true,
},

dateOfBirth: {
  type: Date,
  required: true,
},

panNumber: {
  type: String,
  required: true,
  uppercase: true,
  trim: true,
},

aadhaarNumber: {
  type: String,
  required: true,
  trim: true,
},

panImageUrl: {
  type: String,
  required: true,
},

selfieUrl: {
  type: String,
  required: true,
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
    },
 
    backImageUrl: {
      type: String,
      trim: true,
    },
 
    status: {
      type: String,
      enum: [
        "pending",           // user submitted
        "review_required",   // admin review needed
        "approved",          // verified
        "rejected",          // invalid
        
      ],
      default: "pending",
      index: true,
    },
 
    rejectionReason: {
      type: String,
      trim: true,
    },
 
    verificationProvider: {
      type: String,
      trim: true,
      enum: ["signzy","zoop", "hyperverge", "idfy", "karza", "manual"],
    },
 
    verificationResponse: {
      type: mongoose.Schema.Types.Mixed,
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
 
module.exports.KYC = mongoose.model("Kyc", userKycSchema);
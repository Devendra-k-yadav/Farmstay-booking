const mongoose = require("mongoose");

const blockedDateSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      // ref: "Listing",
      ref: "Farmhouse",
      required: true,              // ✅ MUST (don’t remove)
      index: true,
    },

    bookingId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "FarmhouseBooking", // ✅ since you are using FarmhouseBooking
  index: true,
},

    date: {
      type: Date,
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: ["manual", "booking", "maintenance", "system"], // ✅ keep flexible
      default: "manual",
    },

    note: {
      type: String,
      trim: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,              // ✅ IMPORTANT for permission check
      index: true,
    },
  },
  { timestamps: true }
);

// ✅ prevent duplicate block per day per listing
blockedDateSchema.index({ listingId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("BlockedDate", blockedDateSchema);
const mongoose = require("mongoose");

const listingCalendarSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      index: true,
    },

    date: {
      type: Date,
      required: true,
      index: true,
    },

  
    // ✅ FIXED enum
    source: {
      type: String,
      enum: ["default", "manual_block", "booking"],
      default: "default",
    },

    priceOverride: Number,
  },
  { timestamps: true }
);

// Unique per listing per date
listingCalendarSchema.index({ listingId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("ListingCalendar", listingCalendarSchema);
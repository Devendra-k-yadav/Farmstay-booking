const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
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

    isAvailable: {
      type: Boolean,
      default: true,
    },

    priceOverride: Number,

    source: {
  type: String,
  enum: ["default", "manual_block", "booking"],
  default: "default"
}
  },
  { timestamps: true }
);

// Unique per listing per date
availabilitySchema.index({ listingId: 1, date: 1 }, { unique: true });
availabilitySchema.index({ listingId: 1, date: 1, isAvailable: 1 });

module.exports = mongoose.model("Availability", availabilitySchema);
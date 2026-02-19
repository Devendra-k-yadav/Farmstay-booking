const mongoose = require("mongoose");

const farmhouseReviewSchema = new mongoose.Schema(
  {
    farmhouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farmhouse",
      required: true,
      index: true,
    },
    
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    rating: {
      type: Number,
      required: true,
    },

    categories: {
      cleanliness: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
      accuracy: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
      checkIn: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
      communication: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
      location: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
      value: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
    },

    review: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

// Prevent duplicate reviews by same user
farmhouseReviewSchema.index({ farmhouseId: 1, userId: 1 }, { unique: true });

module.exports = {
  FarmhouseReview: mongoose.model("FarmhouseReview", farmhouseReviewSchema),
};

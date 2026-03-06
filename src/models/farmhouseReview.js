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
              cleanliness: { type: Number, enum: [1,2,3,4,5] },
              accuracy: { type: Number, enum: [1,2,3,4,5] },
              checkIn: { type: Number, enum: [1,2,3,4,5] },
              communication: { type: Number, enum: [1,2,3,4,5] },
              location: { type: Number, enum: [1,2,3,4,5] },
              value: { type: Number, enum: [1,2,3,4,5] },
    },

    review: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
   

  // 👍 Helpful system
  helpfulCount: {
    type: Number,
    default: 0,
  },

  helpfulUsers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  // 🏠 Host reply
  hostReply: {
    message: String,
    repliedAt: Date,
  },

  // 🛡 Moderation
  status: {
    type: String,
    enum: ["pending", "approved", "hidden"],
    default: "approved",
  },
  },
  { timestamps: true },
);

// Prevent duplicate reviews by same user
farmhouseReviewSchema.index({ farmhouseId: 1, userId: 1 }, { unique: true });
// Faster review queries
farmhouseReviewSchema.index({
  farmhouseId: 1,
  status: 1,
  createdAt: -1,
});

module.exports = {
  FarmhouseReview: mongoose.model("FarmhouseReview", farmhouseReviewSchema),
};

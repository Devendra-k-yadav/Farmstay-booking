const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    farmhouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farmhouse",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

wishlistSchema.index({ userId: 1, farmhouseId: 1 }, { unique: true });

module.exports = {
  Wishlist: mongoose.model("Wishlist", wishlistSchema),
};

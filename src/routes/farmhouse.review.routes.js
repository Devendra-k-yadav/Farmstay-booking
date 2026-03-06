const express = require("express");
const router = express.Router();

const {
  addOrUpdateReview,
  replyToReview,
  getFarmhouseReviews,
  getRatingSummary,
  toggleHelpful,
} = require("../controllers/farmhouse.review.controller");

const authenticateUser = require("../middlewares/auth");

// ===============================
// Add Review
// ===============================
router.post("/", authenticateUser, addOrUpdateReview);

// ===============================
// Helpful like
// ===============================
router.post("/helpful/:reviewId", authenticateUser, toggleHelpful);

// ===============================
// Host reply
// ===============================
router.post("/reply/:reviewId", authenticateUser, replyToReview);

// ===============================
// Rating summary (MUST BE BEFORE :farmhouseId)
// ===============================
router.get("/summary/:farmhouseId", getRatingSummary);

// ===============================
// Get reviews
// ===============================
router.get("/:farmhouseId", getFarmhouseReviews);

module.exports = router;
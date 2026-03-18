const { User } = require("../../models/user");
const { User } = require("../../models/user");
const { FarmhouseBooking } = require("../../models/farmhouseBooking");
const { FarmhouseReview } = require("../../models/farmhouseReview");


const getMyProfile = async (req, res) => {
  const { id: userId } = req.user;

  const user = await User.findById(userId).select("firstName lastName email phone imageUrl roles");

  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  res.json({ success: true, data: user });
};


const asyncHandler = require("../../middlewares/asyncHandler");

// ==============================
// GET ALL USERS
// ==============================
exports.getAllUsers = asyncHandler(async (req, res) => {
  let { page = 1, limit = 10 } = req.query;

  page = Math.max(1, Number(page));
  limit = Math.max(1, Number(limit));

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find({ roles: "user" })
      .select("-password")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .lean(),

    User.countDocuments({ roles: "user" }),
  ]);

  res.json({
    success: true,
    data: users,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
    },
  });
});

// ==============================
// GET USER DETAILS
// ==============================
exports.getUserDetails = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.validId,
    roles: "user",
  })
    .select("-password")
    .lean();

  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  res.json({
    success: true,
    data: user,
  });
});

// ==============================
// GET USER REVIEWS
// ==============================
exports.getUserReviews = asyncHandler(async (req, res) => {
  const reviews = await FarmhouseReview.find({ userId: req.validId })
    .populate("farmhouseId", "name location")
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: reviews,
  });
});

// ==============================
// GET USER BOOKINGS
// ==============================
exports.getUserBookings = asyncHandler(async (req, res) => {
  const bookings = await FarmhouseBooking.find({ userId: req.validId })
    .populate("farmhouseId", "name location pricePerNight")
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: bookings,
  });
});

// ==============================
// GET USER ORDERS (PAYMENTS)
// ==============================
exports.getUserOrders = asyncHandler(async (req, res) => {
  const bookings = await FarmhouseBooking.find({ userId: req.validId })
    .select("paymentStatus paymentId paymentMethod finalAmount paidAt")
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: bookings,
  });
});

// ==============================
// UPDATE USER STATUS
// ==============================
exports.updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;

  if (typeof isActive !== "boolean") {
    const err = new Error("isActive must be true/false");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findOneAndUpdate(
    { _id: req.validId, roles: "user" },
    { isActive },
    { new: true, runValidators: true }
  )
    .select("-password")
    .lean();

  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  res.json({
    success: true,
    message: "User status updated",
    data: user,
  });
});


module.exports = {
  getMyProfile
};
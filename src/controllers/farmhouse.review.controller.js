const { FarmhouseReview } = require("../models/farmhouseReview");
const { Farmhouse } = require("../models/farmhouse");
const { FarmhouseBooking } = require("../models/farmhouseBooking");

exports.addOrUpdateReview = async (req, res) => {
  const { id: userId } = req.user;
  const { farmhouseId, categories, review = "" } = req.body;

  // 1️⃣ Validate farmhouse exists
  const farmhouseExists = await Farmhouse.exists({
    _id: farmhouseId,
    status: "active",
    isDeleted: false,
  });

  if (!farmhouseExists) {
    return res.status(404).json({
      success: false,
      message: "Farmhouse not found",
    });
  }

  // 2️⃣ Check completed booking
  const bookingExists = await FarmhouseBooking.exists({
    farmhouseId,
    userId,
    status: "completed",
    checkOut: { $lt: new Date() },
  });

  if (!bookingExists) {
    return res.status(403).json({
      success: false,
      message: "You can review this farmhouse only after completing your stay",
    });
  }

  // 3️⃣ Calculate overall rating
  const categoryValues = Object.values(categories);
  const rating =
    categoryValues.reduce((sum, val) => sum + val, 0) / categoryValues.length;

  const finalRating = Number(rating.toFixed(2));

  // 4️⃣ Upsert review
  const savedReview = await FarmhouseReview.findOneAndUpdate(
    { farmhouseId, userId },
    { categories, rating: finalRating, review },
    { new: true, upsert: true },
  );

  res.json({
    success: true,
    message: "Review saved successfully",
    data: savedReview,
  });
};

exports.getFarmhouseReviews = async (req, res) => {
  const { farmhouseId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const skip = (Number(page) - 1) * Number(limit);

  const totalItems = await FarmhouseReview.countDocuments({
    farmhouseId,
  });

  const reviews = await FarmhouseReview.find({ farmhouseId })
    .populate("userId", "name profileImage")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit))
    .lean();

  const formatted = reviews.map((r) => ({
    _id: r._id,
    rating: r.rating,
    categories: r.categories,
    review: r.review,
    createdAt: r.createdAt,
    user: r.userId,
  }));

  res.json({
    success: true,
    data: formatted,
    pagination: {
      totalItems,
      currentPage: Number(page),
      totalPages: Math.ceil(totalItems / limit),
    },
  });
};

exports.getRatingSummary = async (req, res) => {
  const { farmhouseId } = req.params;

  const summary = await FarmhouseReview.aggregate([
    {
      $match: {
        farmhouseId: new mongoose.Types.ObjectId(farmhouseId),
      },
    },
    {
      $group: {
        _id: null,
        totalReviews: { $sum: 1 },
        averageRating: { $avg: "$rating" },

        cleanliness: { $avg: "$categories.cleanliness" },
        accuracy: { $avg: "$categories.accuracy" },
        checkIn: { $avg: "$categories.checkIn" },
        communication: { $avg: "$categories.communication" },
        location: { $avg: "$categories.location" },
        value: { $avg: "$categories.value" },
      },
    },
  ]);

  const breakdown = await FarmhouseReview.aggregate([
    {
      $match: {
        farmhouseId: new mongoose.Types.ObjectId(farmhouseId),
      },
    },
    {
      $group: {
        _id: "$rating",
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: -1 } },
  ]);

  const result = summary[0] || {};

  res.json({
    success: true,
    data: {
      averageRating: Number((result.averageRating || 0).toFixed(2)),
      totalReviews: result.totalReviews || 0,
      breakdown,
      categories: {
        cleanliness: Number((result.cleanliness || 0).toFixed(2)),
        accuracy: Number((result.accuracy || 0).toFixed(2)),
        checkIn: Number((result.checkIn || 0).toFixed(2)),
        communication: Number((result.communication || 0).toFixed(2)),
        location: Number((result.location || 0).toFixed(2)),
        value: Number((result.value || 0).toFixed(2)),
      },
    },
  });
};

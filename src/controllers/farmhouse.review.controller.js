const { FarmhouseReview } = require("../models/farmhouseReview");
const { Farmhouse } = require("../models/farmhouse");
const { FarmhouseBooking } = require("../models/farmhouseBooking");
const ObjectId = require("mongodb").ObjectId;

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
    status: "confirmed",
    checkOut: { $lt: new Date() },
  });

  if (!bookingExists) {
    return res.status(403).json({
      success: false,
      message: "You can review this farmhouse only after completing your stay",
    });
  }

  // 3️⃣ Calculate overall rating
  const categoryValues = Object.values(categories || {});

if (!categoryValues.length) {
  return res.status(400).json({
    success: false,
    message: "At least one rating category is required",
  });
}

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

exports.replyToReview = async (req, res) => {

const { reviewId } = req.params;
const { message } = req.body;

const review = await FarmhouseReview.findByIdAndUpdate(
reviewId,
{
hostReply: {
message,
repliedAt: new Date(),
},
},
{ new: true }
);

res.json({
success: true,
data: review,
});

};

exports.toggleHelpful = async (req, res) => {

const { id: userId } = req.user;
const { reviewId } = req.params;

const review = await FarmhouseReview.findById(reviewId);

if (!review) {
return res.status(404).json({
success: false,
message: "Review not found",
});
}

const alreadyLiked =
review.helpfulUsers.includes(userId);

if (alreadyLiked) {

review.helpfulUsers.pull(userId);
review.helpfulCount -= 1;

} else {

review.helpfulUsers.push(userId);
review.helpfulCount += 1;

}

await review.save();

res.json({
success: true,
helpfulCount: review.helpfulCount,
});

};


exports.getFarmhouseReviews = async (req, res) => {
  try {
    const { farmhouseId } = req.params;
    const { page = 1, limit = 10, category } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    let filter = { farmhouseId };

    // category filter
    if (category) {
      filter[`categories.${category}`] = { $gte: 4 };
    }

    const totalItems = await FarmhouseReview.countDocuments(filter);

    const reviews = await FarmhouseReview.find(filter)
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
      helpfulCount: r.helpfulCount || 0,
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
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.getReviewHighlights = async (req, res) => {
  try {
    const { farmhouseId } = req.params;

    const highlights = await FarmhouseReview.aggregate([
      {
        $match: {
          farmhouseId: new ObjectId(farmhouseId),
        },
      },
      {
        $group: {
          _id: null,

          cleanliness: {
            $sum: {
              $cond: [{ $gte: ["$categories.cleanliness", 4] }, 1, 0],
            },
          },

          accuracy: {
            $sum: {
              $cond: [{ $gte: ["$categories.accuracy", 4] }, 1, 0],
            },
          },

          checkIn: {
            $sum: {
              $cond: [{ $gte: ["$categories.checkIn", 4] }, 1, 0],
            },
          },

          communication: {
            $sum: {
              $cond: [{ $gte: ["$categories.communication", 4] }, 1, 0],
            },
          },

          location: {
            $sum: {
              $cond: [{ $gte: ["$categories.location", 4] }, 1, 0],
            },
          },

          value: {
            $sum: {
              $cond: [{ $gte: ["$categories.value", 4] }, 1, 0],
            },
          },
        },
      },
    ]);

    const data = highlights[0] || {};

    res.json({
      success: true,
      data: [
        { label: "Cleanliness", count: data.cleanliness || 0 },
        { label: "Accuracy", count: data.accuracy || 0 },
        { label: "Check-in", count: data.checkIn || 0 },
        { label: "Communication", count: data.communication || 0 },
        { label: "Location", count: data.location || 0 },
        { label: "Value", count: data.value || 0 },
      ],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

exports.getRatingSummary = async (req, res) => {
  const { farmhouseId } = req.params;

  const summary = await FarmhouseReview.aggregate([
    {
      $match: {
        farmhouseId: new ObjectId(farmhouseId),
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
        farmhouseId: new ObjectId(farmhouseId),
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

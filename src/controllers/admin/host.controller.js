const { User } = require("../../models/user");
const { Farmhouse } = require("../../models/farmhouse");
const { FarmhouseReview } = require("../../models/farmhouseReview");

const asyncHandler = require("../../middlewares/asyncHandler");

// ===============================
// GET ALL HOSTS
// ===============================
const getAllHosts = asyncHandler(async (req, res) => {
  const hosts = await User.find({ roles: "host" })
    .select("firstName lastName email phone isHostVerified isActive createdAt")
    .lean();

  res.json({ success: true, data: hosts });
});

// ===============================
// GET HOST DETAILS
// ===============================
const getHostDetails = asyncHandler(async (req, res) => {
  const host = await User.findOne({
    _id: req.validId,
    roles: "host",
  }).lean();

  if (!host) {
    const err = new Error("Host not found");
    err.statusCode = 404;
    throw err;
  }

  res.json({ success: true, data: host });
});

// ===============================
// GET HOST PROPERTIES
// ===============================
const getHostProperties = asyncHandler(async (req, res) => {
  const properties = await Farmhouse.find({
    ownerId: req.validId,
    isDeleted: false,
  }).lean();

  res.json({ success: true, data: properties });
});

// ===============================
// GET HOST REVIEWS
// ===============================
const getHostReviews = asyncHandler(async (req, res) => {
  const ids = await Farmhouse.distinct("_id", {
    ownerId: req.validId,
    isDeleted: false,
  });

  const reviews = await FarmhouseReview.find({
    farmhouseId: { $in: ids },
  }).lean();

  res.json({ success: true, data: reviews });
});

// ===============================
// UPDATE HOST STATUS
// ===============================
const updateHostStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;

  if (typeof isActive !== "boolean") {
    const err = new Error("isActive must be true or false");
    err.statusCode = 400;
    throw err;
  }

  const host = await User.findOneAndUpdate(
    { _id: req.validId, roles: "host" },
    { isActive },
    { new: true, runValidators: true }
  ).lean();

  if (!host) {
    const err = new Error("Host not found");
    err.statusCode = 404;
    throw err;
  }

  res.json({ success: true, data: host });
});

// ===============================
// UPDATE PROPERTY STATUS
// ===============================
const updatePropertyStatus = asyncHandler(async (req, res) => {
  const { status, rejectionReason } = req.body;

  const allowedStatuses = ["draft", "pending", "active", "inactive", "rejected"];

  if (!allowedStatuses.includes(status)) {
    const err = new Error("Invalid status value");
    err.statusCode = 400;
    throw err;
  }

  const updateData = { status };

  if (status === "rejected") {
    updateData.rejectionReason = rejectionReason || "Rejected by admin";
  }

  const property = await Farmhouse.findOneAndUpdate(
    { _id: req.validId, isDeleted: false },
    updateData,
    { new: true, runValidators: true }
  ).lean();

  if (!property) {
    const err = new Error("Property not found");
    err.statusCode = 404;
    throw err;
  }

  res.json({ success: true, data: property });
});

// ✅ EXPORT ALL FUNCTIONS
module.exports = {
  getAllHosts,
  getHostDetails,
  getHostProperties,
  getHostReviews,
  updateHostStatus,
  updatePropertyStatus,
};
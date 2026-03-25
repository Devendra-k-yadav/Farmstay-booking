const { Listing } = require("../../models/listing");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");
const { User } = require("../../models/user");

// ================= LIST =================
const getListingList = async (req, res) => {
  const { status = "pending_review", pageNumber = 1, pageSize = 10 } = req.query;

  const page = parseInt(pageNumber);
  const limit = parseInt(pageSize);
  const skip = (page - 1) * limit;

  const filter = { status, isDeleted: false };

  const listings = await Listing.find(filter)
    .populate("hostId", "firstName lastName email phone")
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .lean();

  const formatted = listings.map((item) => ({
    ...item,
    host: item.hostId,
  }));

  formatted.forEach((i) => delete i.hostId);

  const total = await Listing.countDocuments(filter);

  res.json({
    success: true,
    pagination: {
      totalItems: total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    },
    data: formatted,
  });
};

const getListingDetails = async (req, res) => {
  const { listingId } = req.params;

  const listing = await Listing.findOne({
    _id: listingId,
    isDeleted: false,
  })
    .populate("hostId", "firstName lastName email phone")
    .lean();

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: "Listing not found",
    });
  }

  const formatted = {
    ...listing,
    host: listing.hostId,
  };

  delete formatted.hostId;

  res.json({ success: true, data: formatted });
};

const updateListingStatus = async (req, res) => {
  const { listingId } = req.params;
  const { status, rejectionReason } = req.body;

  const listing = await Listing.findById(listingId);
  if (!listing) {
    return res.status(404).json({
      success: false,
      message: "Listing not found",
    });
  }

  const hostId = listing.hostId;

  // ✅ KYC CHECK
  const kyc = await KYC.findOne({ userId: hostId });
  if (!kyc || kyc.status !== "approved") {
    return res.status(400).json({
      success: false,
      message: "KYC must be approved before verifying the farmhouse",
    });
  }

  // ✅ PAYOUT CHECK
  const payout = await PayoutAccount.findOne({ userId: hostId });
  if (!payout || payout.status !== "approved") {
    return res.status(400).json({
      success: false,
      message: "Payout account must be approved before verifying the farmhouse",
    });
  }

  // ✅ UPDATE STATUS
  listing.status = status;
  listing.rejectionReason = status === "rejected" ? rejectionReason : null;

  if (status === "approved") {
    listing.status = "published"; // LIVE

    await User.findByIdAndUpdate(hostId, {
      isHostVerified: true,
      $addToSet: { roles: "host" },
    });
  }

  await listing.save();

  res.json({
    success: true,
    message: `Listing ${status} successfully`,
    data: listing,
  });
};

// ================= EXPORT =================
module.exports = {
  getListingList,
  getListingDetails,
  updateListingStatus,
};
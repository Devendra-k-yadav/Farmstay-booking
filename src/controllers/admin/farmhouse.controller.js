const { Farmhouse } = require("../../models/farmhouse");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");
const { User } = require("../../models/user");

const getFarmhouseList = async (req, res) => {
  const { status = "pending", pageNumber = 1, pageSize = 10 } = req.query;

  const page = parseInt(pageNumber);
  const limit = parseInt(pageSize);
  const skip = (page - 1) * limit;

  const filter = { status, isDeleted: false };

  const farmhouses = await Farmhouse.find(filter)
    .populate("ownerId", "firstName lastName email phone")
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .lean();

  const formattedData = farmhouses.map((record) => {
    const obj = {
      ...record,
      owner: record.ownerId,
    };

    delete obj.ownerId;
    return obj;
  });

  const total = await Farmhouse.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  const pagination = {
    totalItems: total,
    currentPage: page,
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };

  res.json({ success: true, pagination, data: formattedData });
};

const getFarmhouseDetails = async (req, res) => {
  const { farmhouseId } = req.params;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, isDeleted: false })
    .populate("ownerId", "firstName lastName email phone")
    .lean();

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found" });
  }

  const formatted = {
    ...farmhouse,
    owner: farmhouse.ownerId,
  };

  delete formatted.ownerId;

  res.json({ success: true, data: formatted });
};

const updateFarmhouseStatus = async (req, res) => {
  const { farmhouseId } = req.params;
  const { status, rejectionReason } = req.body;

  const farmhouse = await Farmhouse.findById(farmhouseId);
  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found" });
  }

  const ownerId = farmhouse.ownerId;

  const kyc = await KYC.findOne({ userId: ownerId });
  if (!kyc) return res.status(404).json({ success: false, message: "KYC not found for this user" });
  
  if (kyc.status !== "approved") {
    return res.status(400).json({
      success: false,
      message: "KYC must be approved before verifying the farmhouse",
    });
  }

  const payout = await PayoutAccount.findOne({ userId: ownerId });
  if (!payout) {
    return res.status(404).json({ success: false, message: "Payout account not submitted for this user" });
  }

  if (payout.status !== "approved") {
    return res.status(400).json({
      success: false,
      message: "Payout account must be approved before verifying the farmhouse",
    });
  }

  farmhouse.status = status;
  farmhouse.rejectionReason = status === "rejected" ? rejectionReason : null;

  if (status === "approved") {
    farmhouse.status = "active"; // listing goes live

    const user = await User.findById(ownerId);
    if (user && !user.isHostVerified) {
      await User.findByIdAndUpdate(ownerId, { isHostVerified: true });
    }
  }

  await farmhouse.save();

  res.json({
    success: true,
    message: `Farmhouse ${status} successfully`,
    data: farmhouse,
  });
};

module.exports = {
  getFarmhouseList,
  getFarmhouseDetails,
  updateFarmhouseStatus,
};

const { Farmhouse } = require("../../models/farmhouse");

const getFarmhouseList = async (req, res) => {
  const { status = "pending", pageNumber = 1, pageSize = 10 } = req.query;

  const page = parseInt(pageNumber);
  const limit = parseInt(pageSize);
  const skip = (page - 1) * limit;

  const filter = { verificationStatus: status, isDeleted: false };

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
  const { status, rejectionReason } = req.body; // status: pending/approved/rejected

  const farmhouse = await Farmhouse.findById(farmhouseId);
  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found" });
  }

  farmhouse.verificationStatus = status;
  farmhouse.rejectionReason = status === "rejected" ? rejectionReason : null;

  // If approved → activate listing
  if (status === "approved") {
    farmhouse.status = "active";
    await User.findByIdAndUpdate(userId, { isHostVerified: true });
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

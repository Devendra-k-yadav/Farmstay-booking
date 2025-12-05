const { PayoutAccount } = require("../../models/payoutAccount");

const getPayoutList = async (req, res) => {
  const { status = "pending", pageNumber = 1, pageSize = 10 } = req.query;

  const page = parseInt(pageNumber);
  const limit = parseInt(pageSize);
  const skip = (page - 1) * limit;

  const filter = { status };

  const payouts = await PayoutAccount.find(filter)
    .populate("userId", "firstName lastName email phone roles")
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .lean();

  const formattedData = payouts.map((record) => {
    const obj = {
      ...record,
      user: record.userId,
    };

    delete obj.userId;
    return obj;
  });

  const total = await PayoutAccount.countDocuments(filter);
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

const getPayoutDetails = async (req, res) => {
  const { userId } = req.params;

  const payout = await PayoutAccount.findOne({ userId })
    .populate("userId", "firstName lastName email phone roles")
    .lean();

  if (!payout) {
    return res.status(404).json({ success: false, message: "Payout account not found" });
  }

  const formatted = {
    ...payout,
    user: payout.userId,
  };

  delete formatted.userId;

  res.json({ success: true, data: formatted });
};

const updatePayoutStatus = async (req, res) => {
  const { userId } = req.params;
  const { status, rejectionReason } = req.body;

  const payout = await PayoutAccount.findOne({ userId });
  if (!payout) {
    return res.status(404).json({ success: false, message: "Payout account record not found" });
  }

  payout.status = status;
  payout.rejectionReason = status === "rejected" ? rejectionReason : null;

  await payout.save();

  res.json({
    success: true,
    message: `Payout account ${status} successfully`,
    data: payout,
  });
};

module.exports = {
  getPayoutList,
  getPayoutDetails,
  updatePayoutStatus,
};

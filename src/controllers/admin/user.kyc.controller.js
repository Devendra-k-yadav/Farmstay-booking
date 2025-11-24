const { UserKYC } = require("../../models/userKyc");
const { User } = require("../../models/user");

const updateKycStatus = async (req, res) => {
  const { userId } = req.params;
  const { status, rejectionReason } = req.body;

  const kyc = await UserKYC.findOne({ userId });
  if (!kyc) return res.status(404).json({ success: false, message: "KYC record not found" });
  
  kyc.status = status;
  kyc.rejectionReason = status === "rejected" ? rejectionReason : null;
  await kyc.save();

  await User.findByIdAndUpdate(userId, { kycVerified: status === "approved" });

  res.json({ success: true, message: `KYC ${status} successfully`, data: kyc });
};

const getKycsList = async (req, res) => {
  const { status = "pending", pageNumber = 1, pageSize = 10 } = req.query;

  const page = parseInt(pageNumber);
  const limit = parseInt(pageSize);
  const skip = (page - 1) * limit;

  const kycs = await UserKYC.find({ status })
    .populate("userId", "firstName lastName email phone")
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .lean();

  const formattedData = kycs.map((record) => {
    const obj = {
      ...record,
      user: record.userId,
    };

    delete obj.userId;
    return obj;
  });

  const total = await UserKYC.countDocuments({ status });
  const totalPages = Math.ceil(total / limit);

  const pagination = {
    totalItems: total,
    currentPage: page,
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };

  res.json({
    success: true,
    data: formattedData,
    pagination,
  });
};

const getKycDetails = async (req, res) => {
  const { userId } = req.params;

  const kyc = await UserKYC.findOne({ userId })
    .populate("userId", "firstName lastName email phone")
    .lean();


  if (!kyc) return res.status(404).json({ success: false, message: "KYC not found" });
  
  res.json({ success: true, data: kyc });
};

module.exports = {
  getKycDetails,
  getKycsList,
  updateKycStatus,
};

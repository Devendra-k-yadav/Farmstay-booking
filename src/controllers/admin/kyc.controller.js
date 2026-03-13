const { KYC } = require("../../models/kyc");
const { User } = require("../../models/user");

const updateKycStatus = async (req, res) => {
  try {

    const { userId } = req.params;
    const { status, rejectionReason } = req.body;

    const allowedStatuses = [
      "review-required",
      "approved",
      "rejected"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status"
      });
    }

    const kyc = await KYC.findOne({ userId });

    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: "KYC record not found"
      });
    }

    kyc.status = status;

    if (status === "rejected") {
      kyc.rejectionReason = rejectionReason || "Rejected by admin";
    } else {
      kyc.rejectionReason = null;
    }

    if (status === "approved") {
      kyc.verifiedAt = new Date();
    }

    await kyc.save();

    await User.findByIdAndUpdate(userId, {
      kycVerified: status === "approved"
    });

    res.json({
      success: true,
      message: `KYC ${status} successfully`,
      data: kyc
    });

  } catch (error) {

    console.error("Admin Update KYC Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update KYC"
    });

  }
};

const getKycsList = async (req, res) => {
  const { status = "pending", pageNumber = 1, pageSize = 10 } = req.query;

  const page = parseInt(pageNumber);
  const limit = parseInt(pageSize);
  const skip = (page - 1) * limit;

  const kycs = await KYC.find({ status })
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

  const total = await KYC.countDocuments({ status });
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

  const kyc = await KYC.findOne({ userId })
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

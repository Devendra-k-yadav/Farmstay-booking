const { PayoutAccount } = require("../../models/payoutAccount");
const { User } = require("../../models/user");
const { KYC } = require("../../models/kyc");

const createPayoutAccount = async (req, res) => {
  const { id: userId } = req.user;
  const { bankDetails } = req.body;

  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  
  const kyc = await KYC.findOne({ userId });
  if (!kyc) {
    return res.status(400).json({ 
      success: false, 
      message: "Complete KYC before adding payout details." 
    });
  }

  const existing = await PayoutAccount.findOne({ userId });
  if (existing) {
    return res.status(400).json({
      success: false,
      message: "Payout account already submitted. Please update instead."
    });
  }

  const payout = await PayoutAccount.create({
    userId,
    bankDetails,
  });

  await User.findByIdAndUpdate(userId, { hostOnboardingStep: 4 });

  res.status(201).json({
    success: true,
    message: "Payout account created successfully",
    data: payout,
  });
};

const updatePayoutAccount = async (req, res) => {
  const { id: userId } = req.user;
  const { bankDetails } = req.body;

  const payoutAccount = await PayoutAccount.findOne({ userId }).lean();
  if (!payoutAccount) {
    return res.status(404).json({
      success: false,
      message: "Payout account not found. Please create it first."
    });
  }

  const updatedData = { ...payoutAccount };

  if (bankDetails) {
    updatedData.bankDetails = {
      ...payoutAccount.bankDetails,
      ...updates.bankDetails,
    };
  }

  const savedPayout = await PayoutAccount.findOneAndUpdate(
    { userId },
    { $set: updatedData },
    { new: true }
  );

  await User.findByIdAndUpdate(userId, { hostOnboardingStep: 4 });

  res.json({
    success: true,
    message: "Payout account updated successfully",
    data: savedPayout
  });
};

module.exports = {
  createPayoutAccount,
  updatePayoutAccount,
};

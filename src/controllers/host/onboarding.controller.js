const { User } = require("../../models/user");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");

const getOnboardingStatus = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const user = await User.findById(userId);
    const kyc = await KYC.findOne({ userId });
    const payout = await PayoutAccount.findOne({ userId });

    res.json({
      success: true,
      data: {
        step: user.hostOnboardingStep,
        kycCompleted: kyc?.status === "approved",
        payoutCompleted: payout?.status === "approved",
      },
    });
  } catch (error) {
    console.error("Onboarding status error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { getOnboardingStatus };
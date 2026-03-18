const { PayoutAccount } = require("../../models/payoutAccount");
const { User } = require("../../models/user");
const { KYC } = require("../../models/kyc");
const { verifyBankAccount } = require("../../services/zoopBankVerification");

// =====================================================
// CREATE PAYOUT ACCOUNT
// =====================================================

const createPayoutAccount = async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { bankDetails } = req.body;

    // Check user
    const user = await User.findById(userId);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    // Check KYC completed
    const kyc = await KYC.findOne({ userId });
    if (!kyc)
      return res.status(400).json({
        success: false,
        message: "Complete KYC before adding payout details.",
      });

    // Prevent duplicate payout account
    const existing = await PayoutAccount.findOne({ userId });

if (existing && existing.status !== "rejected") {
  return res.status(400).json({
    success: false,
    message: "Payout account already submitted. Please update instead.",
  });
}

    // =====================================================
    // STEP 1: SAVE PAYOUT ACCOUNT (PENDING)
    // =====================================================

    const payout = await PayoutAccount.create({
      userId,
      bankDetails,
      verificationProvider: "zoop",
      status: "pending",
    });

    // =====================================================
    // STEP 2: CALL ZOOP BANK VERIFICATION API
    // =====================================================

    const zoopResponse = await verifyBankAccount(bankDetails);

    let status = "rejected";
    let rejectionReason = null;

    // =====================================================
    // STEP 3: PROCESS ZOOP RESPONSE
    // =====================================================

    if (zoopResponse && zoopResponse.response_status === "SUCCESS") {
      const result = zoopResponse.result;

      if (result?.account_exists) {
        // If name matches properly
        if (result.name_match_score >= 0.8) {
          status = "approved";
        } else {
          status = "review_required";
        }
      } else {
        status = "rejected";
        rejectionReason = "Bank account not found";
      }
    } else {
      status = "pending";
      rejectionReason = "Bank verification service failed,pending admin review";
    }

    // =====================================================
    // STEP 4: UPDATE PAYOUT ACCOUNT STATUS
    // =====================================================

    const updatedPayout = await PayoutAccount.findByIdAndUpdate(
      payout._id,
      {
        status,
        rejectionReason,
        verificationResponse: zoopResponse,
        verifiedAt: status === "approved" ? new Date() : null,
      },
      { new: true }
    );

    // Update onboarding step
    await User.findByIdAndUpdate(userId, { hostOnboardingStep: 4 });

    res.status(201).json({
      success: true,
      message: "Payout account processed successfully",
      data: updatedPayout,
    });
  } catch (error) {
    console.error("Create payout error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// =====================================================
// UPDATE PAYOUT ACCOUNT
// =====================================================

const updatePayoutAccount = async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { bankDetails } = req.body;

    const payoutAccount = await PayoutAccount.findOne({ userId });

    if (!payoutAccount) {
      return res.status(404).json({
        success: false,
        message: "Payout account not found. Please create it first.",
      });
    }

    // =====================================================
    // VERIFY BANK AGAIN USING ZOOP
    // =====================================================

    const zoopResponse = await verifyBankAccount(bankDetails);

    let status = "rejected";
    let rejectionReason = null;

    if (zoopResponse && zoopResponse.response_status === "SUCCESS") {
      const result = zoopResponse.result;

      if (result?.account_exists) {
        if (result.name_match_score >= 0.8) {
          status = "approved";
        } else {
          status = "review_required";
        }
      } else {
        status = "rejected";
        rejectionReason = "Bank account not found";
      }
    } else {
      status = "pending";
      rejectionReason = "Bank verification service failed,pending admin review";
    }

    const updated = await PayoutAccount.findOneAndUpdate(
      { userId },
      {
        $set: {
          bankDetails,
          verificationProvider: "zoop",
          verificationResponse: zoopResponse,
          status,
          rejectionReason,
          verifiedAt: status === "approved" ? new Date() : null,
        },
      },
      { new: true }
    );

    await User.findByIdAndUpdate(userId, { hostOnboardingStep: 4 });

    res.json({
      success: true,
      message: "Payout account updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Update payout error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  createPayoutAccount,
  updatePayoutAccount,
};
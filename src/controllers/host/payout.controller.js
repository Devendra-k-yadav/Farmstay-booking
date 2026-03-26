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

    // Prevent duplicate payout account (STRICT PRODUCTION FLOW)
const existing = await PayoutAccount.findOne({ userId });

if (existing) {
  if (existing.status === "approved") {
    return res.status(400).json({
      success: false,
      message: "Payout account already approved. Cannot create again.",
    });
  }

  if (existing.status === "review_required") {
    return res.status(400).json({
      success: false,
      message:
        "Payout account is under admin review. Please wait for approval/rejection.",
    });
  }

  if (existing.status === "pending" || existing.status === "verifying") {
    return res.status(400).json({
      success: false,
      message:
        "Payout account is being verified. Please wait before retrying.",
    });
  }

  // Only rejected is allowed to recreate
  if (existing.status !== "rejected") {
    return res.status(400).json({
      success: false,
      message: "Payout account already exists.",
    });
  }
}

    // =====================================================
    // STEP 1: SAVE PAYOUT ACCOUNT (PENDING)WITH DUPLICATE SAFETY
    // =====================================================

    let payout;

try {
  payout = await PayoutAccount.create({
    userId,
    bankDetails,
    verificationProvider: "zoop",
    status: "pending",
  });
} catch (err) {
  // Handle duplicate key error (race condition fix)
  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: "Payout account already exists,need to update instead of create.",
    });
  }
  throw err; // let outer catch handle other errors
}

    // =====================================================
    // STEP 2: CALL ZOOP BANK VERIFICATION API
    // =====================================================

    const zoopResponse = await verifyBankAccount(bankDetails);

    let status = "rejected";
    let rejectionReason = null;

    // =====================================================
    // STEP 3: PROCESS ZOOP RESPONSE
    // =====================================================

    if (zoopResponse) {
  //  CASE 1: API success = false (invalid account / no record)
  if (!zoopResponse.success) {
    if (
      zoopResponse.response_message === "No Record Found" ||
      zoopResponse?.metadata?.reason_code === "IAN"
    ) {
      status = "rejected";
      rejectionReason = "Invalid bank account details";
    } else {
      status = "review_required";
      rejectionReason = "Bank verification failed. Sent for manual review.";
    }
  } else {
    //  CASE 2: API success = true
    const result = zoopResponse.result;

    const matchScore = parseFloat(result?.name_match_score || "0");

    //  STEP 1: Check account exists
    if (result?.verification_status === "VERIFIED") {
      //  STEP 2: Check name match
      if (matchScore >= 80) {
        status = "approved";
      } else {
        status = "review_required";
        rejectionReason = "Name mismatch, sent for admin review";
      }
    } else {
      status = "rejected";
      rejectionReason = "Bank account verification failed";
    }
  }
} else {
  // CASE 3: API totally failed (timeout/null)
  status = "review_required";
  rejectionReason = "Bank verification failed. Sent for manual review.";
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
      message: `Payout account status: ${status}`,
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

    // BLOCK UPDATE BASED ON STATUS (PRODUCTION RULE)
    // =====================================================

    if (payoutAccount.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "Approved payout account cannot be updated.",
      });
    }

    if (payoutAccount.status === "review_required") {
      return res.status(400).json({
        success: false,
        message:
          "Payout account is under admin review. You cannot update now.",
      });
    }

    if (
      payoutAccount.status === "pending" ||
      payoutAccount.status === "verifying"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Payout account verification in progress. Please wait.",
      });
    }

    // =====================================================
    // VERIFY BANK AGAIN USING ZOOP
    // =====================================================

    const zoopResponse = await verifyBankAccount(bankDetails);

    let status = "rejected";
    let rejectionReason = null;

    if (zoopResponse) {
  //  CASE 1: API success = false (invalid account / no record)
  if (!zoopResponse.success) {
    if (
      zoopResponse.response_message === "No Record Found" ||
      zoopResponse?.metadata?.reason_code === "IAN"
    ) {
      status = "rejected";
      rejectionReason = "Invalid bank account details";
    } else {
      status = "review_required";
      rejectionReason = "Bank verification failed. Sent for manual review.";
    }
  } else {
    //  CASE 2: API success = true
    const result = zoopResponse.result;

    const matchScore = parseFloat(result?.name_match_score || "0");

    //  STEP 1: Check account exists
    if (result?.verification_status === "VERIFIED") {
      //  STEP 2: Check name match
      if (matchScore >= 80) {
        status = "approved";
      } else {
        status = "review_required";
        rejectionReason = "Name mismatch, sent for admin review";
      }
    } else {
      status = "rejected";
      rejectionReason = "Bank account verification failed";
    }
  }
} else {
  // CASE 3: API totally failed (timeout/null)
  status = "review_required";
  rejectionReason = "Bank verification failed. Sent for manual review.";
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
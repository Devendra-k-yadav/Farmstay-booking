const { KYC } = require("../../models/kyc");
const { User } = require("../../models/user");
const { randomString } = require("../../utils/stringUtils");

const createS3Client = require("../../config/s3");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

const { verifyKycWithZoop } = require("../../services/zoopKycService");

const {
  validateCreateKyc,
  validateUpdateKyc,
} = require("../../validations/kyc.validation");

const bufferToBase64 = (buffer) => buffer.toString("base64");

const extractDocumentNumber = (zoopResponse) => {
  return (
    zoopResponse?.result?.card_info?.card_number ||
    zoopResponse?.result?.data?.document_number ||
    zoopResponse?.result?.data?.id_number ||
    zoopResponse?.result?.data?.aadhaar_number ||
    null
  );
};

/*
GET MY KYC STATUS
*/
const getMyKycStatus = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const kyc = await KYC.findOne({ userId }).lean();
    const user = await User.findById(userId).lean();

    if (!kyc) {
      return res.json({
        success: true,
        data: {
          kycSubmitted: false,
          kycVerified: false,
          status: "not_submitted",
        },
      });
    }

    res.json({
      success: true,
      data: {
        kycSubmitted: true,
        kycVerified: user.kycVerified,
        status: kyc.status,
        documentType: kyc.documentType,
        documentNumber: kyc.documentNumber,
        frontImageUrl: kyc.frontImageUrl,
        backImageUrl: kyc.backImageUrl,
        panImageUrl: kyc.panImageUrl,
        selfieUrl: kyc.selfieUrl,
        rejectionReason: kyc.rejectionReason || null,
      },
    });
  } catch (error) {
    console.error("Get KYC Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch KYC status",
    });
  }
};

/*
CREATE KYC
*/
const createKyc = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const { error } = validateCreateKyc(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const {
      documentType,
      documentNumber,
      fullName,
      dateOfBirth,
      panNumber,
      aadhaarNumber,
    } = req.body;

    const { frontImage, backImage, panImage, selfie } = req.files || {};

    if (!frontImage || !backImage || !panImage || !selfie) {
      return res.status(400).json({
        success: false,
        message: "All documents (front, back, pan, selfie) are required",
      });
    }

    // FILE VALIDATION
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];

    const validateFile = (file) =>
      allowedTypes.includes(file.mimetype) &&
      file.size <= 5 * 1024 * 1024;

    if (
      !validateFile(frontImage[0]) ||
      !validateFile(backImage[0]) ||
      !validateFile(panImage[0])
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid file type or size exceeded (5MB)",
      });
    }

    // SELFIE CHECK (basic liveness placeholder)
    if (!selfie[0].mimetype.startsWith("image/")) {
      return res.status(400).json({
        success: false,
        message: "Invalid selfie format",
      });
    }

    const existing = await KYC.findOne({ userId });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "KYC already submitted. Use update API.",
      });
    }

    /*
    ======================
    S3 UPLOAD
    ======================
    */

    const s3 = createS3Client();

    const frontKey = `kyc/${userId}/front-${randomString()}-${frontImage[0].originalname}`;
    const backKey = `kyc/${userId}/back-${randomString()}-${backImage[0].originalname}`;
    const panKey = `kyc/${userId}/pan-${randomString()}-${panImage[0].originalname}`;
    const selfieKey = `kyc/${userId}/selfie-${randomString()}-${selfie[0].originalname}`;

    const uploadToS3 = async (key, file) => {
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          ACL: "public-read",
        })
      );
    };

    await uploadToS3(frontKey, frontImage[0]);
    await uploadToS3(backKey, backImage[0]);
    await uploadToS3(panKey, panImage[0]);
    await uploadToS3(selfieKey, selfie[0]);

    const baseUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com`;

    const frontImageUrl = `${baseUrl}/${frontKey}`;
    const backImageUrl = `${baseUrl}/${backKey}`;
    const panImageUrl = `${baseUrl}/${panKey}`;
    const selfieUrl = `${baseUrl}/${selfieKey}`;

    /*
    ======================
    SAVE DB
    ======================
    */

    const kyc = await KYC.create({
      userId,
      documentType,
      documentNumber,
      fullName,
      dateOfBirth,
      panNumber,
      aadhaarNumber,
      frontImageUrl,
      backImageUrl,
      panImageUrl,
      selfieUrl,
      status: "pending",
      verificationProvider: "zoop",
    });

    /*
    ======================
    ZOOP VERIFY
    ======================
    */

    const zoopResponse = await verifyKycWithZoop({
      frontBase64: bufferToBase64(frontImage[0].buffer),
      backBase64: bufferToBase64(backImage[0].buffer),
      documentType,
    });

    let status = "rejected";
    let rejectionReason = null;

    if (zoopResponse?.success) {
      console.log("Zoop Response:", zoopResponse);
      const extractedNumber = extractDocumentNumber(zoopResponse);

      if (
        extractedNumber &&
        extractedNumber.toLowerCase() === documentNumber.toLowerCase()
      ) {
        status = "review_required";
      } else {
        rejectionReason = "Document number mismatch";
      }
    } else {
      status = "review_required";
      rejectionReason = "Zoop verification failed - manual review required";
    }

    kyc.status = status;
    kyc.rejectionReason = rejectionReason;
    kyc.verificationResponse = zoopResponse;

    await kyc.save();

    await User.findByIdAndUpdate(userId, {
      kycVerified: false,
      hostOnboardingStep: 3,
    });

    res.status(201).json({
      success: true,
      message: "KYC submitted successfully",
      data: { status, kyc },
    });
  } catch (error) {
    console.error("Create KYC Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to submit KYC",
    });
  }
};

/*
UPDATE KYC
*/
const updateKyc = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const {
      documentType,
      documentNumber,
      fullName,
      dateOfBirth,
      panNumber,
      aadhaarNumber,
    } = req.body;

    const { frontImage, backImage, panImage, selfie } = req.files || {};

    if (!frontImage || !backImage || !panImage || !selfie) {
      return res.status(400).json({
        success: false,
        message: "All documents required for re-verification",
      });
    }

    const kyc = await KYC.findOne({ userId });

    // ================================
// 🔒 STATUS CHECK LOGIC
// ================================

if (kyc.status === "review_required") {
  return res.status(400).json({
    success: false,
    message: "KYC is under review. You cannot update until admin takes action.",
  });
}

if (kyc.status === "approved") {
  return res.status(400).json({
    success: false,
    message: "KYC already approved. Update not allowed.",
  });
}

    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: "KYC not found",
      });
    }

    const s3 = createS3Client();

    /*
    ================================
    DELETE OLD FILES (SAFE DELETE)
    ================================
    */

    const deleteFromS3 = async (url) => {
      try {
        if (!url) return;

        const key = url.split(".amazonaws.com/")[1];

        await s3.send(
          new DeleteObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: key,
          })
        );
      } catch (err) {
        console.error("S3 Delete Error:", err.message);
      }
    };

    await deleteFromS3(kyc.frontImageUrl);
    await deleteFromS3(kyc.backImageUrl);
    await deleteFromS3(kyc.panImageUrl);
    await deleteFromS3(kyc.selfieUrl);

    /*
    ================================
    UPLOAD NEW FILES
    ================================
    */

    const uploadToS3 = async (key, file) => {
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          ACL: "public-read",
        })
      );
    };

    const frontKey = `kyc/${userId}/front-${randomString()}-${frontImage[0].originalname}`;
    const backKey = `kyc/${userId}/back-${randomString()}-${backImage[0].originalname}`;
    const panKey = `kyc/${userId}/pan-${randomString()}-${panImage[0].originalname}`;
    const selfieKey = `kyc/${userId}/selfie-${randomString()}-${selfie[0].originalname}`;

    await uploadToS3(frontKey, frontImage[0]);
    await uploadToS3(backKey, backImage[0]);
    await uploadToS3(panKey, panImage[0]);
    await uploadToS3(selfieKey, selfie[0]);

    const baseUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com`;

    /*
    ================================
    UPDATE DB
    ================================
    */

    kyc.frontImageUrl = `${baseUrl}/${frontKey}`;
    kyc.backImageUrl = `${baseUrl}/${backKey}`;
    kyc.panImageUrl = `${baseUrl}/${panKey}`;
    kyc.selfieUrl = `${baseUrl}/${selfieKey}`;

    if (documentType) kyc.documentType = documentType;
    if (documentNumber) kyc.documentNumber = documentNumber;
    if (fullName) kyc.fullName = fullName;
    if (dateOfBirth) kyc.dateOfBirth = dateOfBirth;
    if (panNumber) kyc.panNumber = panNumber;
    if (aadhaarNumber) kyc.aadhaarNumber = aadhaarNumber;

    kyc.status = "pending";
    kyc.rejectionReason = null;

    await kyc.save();

    /*
    ================================
    ZOOP VERIFICATION
    ================================
    */

    const zoopResponse = await verifyKycWithZoop({
      frontBase64: bufferToBase64(frontImage[0].buffer),
      backBase64: bufferToBase64(backImage[0].buffer),
      documentType: kyc.documentType,
    });

    let status = "rejected";
    let rejectionReason = null;

    if (zoopResponse?.success) {
      const extractedNumber = extractDocumentNumber(zoopResponse);

      if (
        extractedNumber &&
        extractedNumber.toLowerCase() ===
          kyc.documentNumber.toLowerCase()
      ) {
        status = "review_required";
      } else {
        rejectionReason = "Document number mismatch";
      }
    } else {
      status = "review_required";
      rejectionReason = "Zoop verification failed";
    }

    /*
    ================================
    FINAL UPDATE
    ================================
    */

    kyc.status = status;
    kyc.rejectionReason = rejectionReason;
    kyc.verificationResponse = zoopResponse;
    kyc.verifiedAt = null;

    await kyc.save();

    await User.findByIdAndUpdate(userId, {
      kycVerified: false,
    });

    res.json({
      success: true,
      message: "KYC updated successfully",
      data: { status, kyc },
    });
  } catch (error) {
    console.error("Update KYC Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update KYC",
    });
  }
};

module.exports = {
  getMyKycStatus,
  createKyc,
  updateKyc,
};
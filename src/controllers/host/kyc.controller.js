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

    const { documentType, documentNumber } = req.body;
    const { frontImage, backImage } = req.files || {};

    if (!frontImage || !backImage) {
      return res.status(400).json({
        success: false,
        message: "Front and back images required",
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
    ====================================
    1️⃣ UPLOAD IMAGES TO S3
    ====================================
    */

    const s3 = createS3Client();

    const frontKey = `kyc/${userId}/front-${randomString()}-${frontImage[0].originalname}`;
    const backKey = `kyc/${userId}/back-${randomString()}-${backImage[0].originalname}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: frontKey,
        Body: frontImage[0].buffer,
        ContentType: frontImage[0].mimetype,
        ACL: "public-read",
      })
    );

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: backKey,
        Body: backImage[0].buffer,
        ContentType: backImage[0].mimetype,
        ACL: "public-read",
      })
    );

    const frontImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${frontKey}`;
    const backImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${backKey}`;

    /*
    ====================================
    2️⃣ SAVE KYC IN DB (PENDING)
    ====================================
    */

    const kyc = await KYC.create({
      userId,
      documentType,
      documentNumber,
      frontImageUrl,
      backImageUrl,
      status: "pending",
      verificationProvider: "zoop",
    });

    /*
    ====================================
    3️⃣ CALL ZOOP OCR
    ====================================
    */

    const zoopResponse = await verifyKycWithZoop({
      frontBase64: bufferToBase64(frontImage[0].buffer),
      backBase64: bufferToBase64(backImage[0].buffer),
      documentType,
    });

    /*
    ====================================
    4️⃣ UPDATE STATUS BASED ON ZOOP
    ====================================
    */

    let status = "rejected";
    let rejectionReason = null;

    if (zoopResponse?.success) {
      const extractedNumber = extractDocumentNumber(zoopResponse);

      if (
        extractedNumber &&
        extractedNumber.toLowerCase() === documentNumber.toLowerCase()
      ) {
        status = "review_required";
      } else {
        status = "rejected";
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
      data: {
        status,
        kyc,
      },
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
    const { documentType, documentNumber } = req.body;
    const { frontImage, backImage } = req.files || {};

    if (!frontImage || !backImage) {
      return res.status(400).json({
        success: false,
        message: "Front and Back images required for re-verification",
      });
    }

    const kyc = await KYC.findOne({ userId });

    if (!kyc) {
      return res.status(404).json({
        success: false,
        message: "KYC not found",
      });
    }

    const s3 = createS3Client();

    /*
    ================================
    DELETE OLD FILES
    ================================
    */

    if (kyc.frontImageUrl) {
      const oldFrontKey = kyc.frontImageUrl.split(".amazonaws.com/")[1];

      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: oldFrontKey,
        })
      );
    }

    if (kyc.backImageUrl) {
      const oldBackKey = kyc.backImageUrl.split(".amazonaws.com/")[1];

      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: oldBackKey,
        })
      );
    }

    /*
    ================================
    UPLOAD NEW FILES
    ================================
    */

    const frontKey = `kyc/${userId}/front-${randomString()}-${frontImage[0].originalname}`;
    const backKey = `kyc/${userId}/back-${randomString()}-${backImage[0].originalname}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: frontKey,
        Body: frontImage[0].buffer,
        ContentType: frontImage[0].mimetype,
        ACL: "public-read",
      })
    );

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: backKey,
        Body: backImage[0].buffer,
        ContentType: backImage[0].mimetype,
        ACL: "public-read",
      })
    );

    const frontImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${frontKey}`;
    const backImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${backKey}`;

    /*
    ================================
    SAVE UPDATED FILES IN DB
    STATUS = PENDING
    ================================
    */

    kyc.frontImageUrl = frontImageUrl;
    kyc.backImageUrl = backImageUrl;

    if (documentType) kyc.documentType = documentType;
    if (documentNumber) kyc.documentNumber = documentNumber;

    kyc.status = "pending";
    kyc.rejectionReason = null;

    await kyc.save();

    /*
    ================================
    BASE64 CONVERSION
    ================================
    */

    const frontBase64 = bufferToBase64(frontImage[0].buffer);
    const backBase64 = bufferToBase64(backImage[0].buffer);

    /*
    ================================
    ZOOP OCR VERIFICATION
    ================================
    */

    const zoopResponse = await verifyKycWithZoop({
      frontBase64,
      backBase64,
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
        status = "rejected";
        rejectionReason = "Document number mismatch";
      }
    } else {
  status = "review_required";
  rejectionReason = "Zoop verification failed - manual review required";
}

    /*
    ================================
    UPDATE FINAL STATUS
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
      data: {
        status,
        kyc,
      },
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
const { KYC } = require("../../models/kyc");
const { User } = require("../../models/user");
const { randomString } = require("../../utils/stringUtils");
const createS3Client = require("../../config/s3");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

const getMyKycStatus = async (req, res) => {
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
        message: "KYC has not been submitted.",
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
};

const createKyc = async (req, res) => {
  const { id: userId } = req.user;
  const { documentType, documentNumber } = req.body;
  const { frontImage, backImage } = req.files;

  if (!frontImage || frontImage.length === 0) {
    return res.status(400).json({ success: false, message: "Front image is required" });
  }

  if (!backImage || backImage.length === 0) {
    return res.status(400).json({ success: false, message: "Back image is required" });
  }

  const existingKyc = await KYC.findOne({ userId });

  if (existingKyc) {
    return res.status(400).json({ success: false, message: "KYC already submitted. Please update instead." });
  }

  const s3 = createS3Client();

  const frontKey = `kyc/${userId}/front-${randomString()}-${frontImage[0].originalname}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: frontKey,
      Body: frontImage[0].buffer,
      ContentType: frontImage[0].mimetype,
      ACL: "public-read",
    })
  );
  const frontImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${frontKey}`;

  const backKey = `kyc/${userId}/back-${randomString()}-${backImage[0].originalname}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: backKey,
      Body: backImage[0].buffer,
      ContentType: backImage[0].mimetype,
      ACL: "public-read",
    })
  );
  const backImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${backKey}`;

  const kyc = await KYC.create({
    userId,
    documentType,
    documentNumber,
    frontImageUrl,
    backImageUrl,
    status: "pending",
  });

  await User.findByIdAndUpdate(userId, { hostOnboardingStep: 3 });

  res.status(201).json({
    success: true,
    message: "KYC submitted successfully. Awaiting verification.",
    data: kyc,
  });
};

const updateKyc = async (req, res) => {
  const { id: userId } = req.user;
  const { documentType, documentNumber } = req.body;
  const { frontImage, backImage } = req.files;

  const kyc = await KYC.findOne({ userId });
  if (!kyc) {
    return res.status(404).json({ success: false, message: "KYC not found. Please submit KYC first." });
  }

  const s3 = createS3Client();

  if (frontImage && frontImage.length > 0) {
    if (kyc.frontImageUrl) {
      const oldFrontKey = kyc.frontImageUrl.split(".amazonaws.com/")[1];
      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: oldFrontKey,
        })
      );
    }

    const newFrontKey = `kyc/${userId}/front-${randomString()}-${frontImage[0].originalname}`;
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: newFrontKey,
        Body: frontImage[0].buffer,
        ContentType: frontImage[0].mimetype,
        ACL: "public-read",
      })
    );

    kyc.frontImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${newFrontKey}`;
  }

  if (backImage && backImage.length > 0) {
    if (kyc.backImageUrl) {
      const oldBackKey = kyc.backImageUrl.split(".amazonaws.com/")[1];
      await s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: oldBackKey,
        })
      );
    }

    const newBackKey = `kyc/${userId}/back-${randomString()}-${backImage[0].originalname}`;
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: newBackKey,
        Body: backImage[0].buffer,
        ContentType: backImage[0].mimetype,
        ACL: "public-read",
      })
    );

    kyc.backImageUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${newBackKey}`;
  }

  if (documentType) kyc.documentType = documentType;
  if (documentNumber) kyc.documentNumber = documentNumber;

  kyc.status = "pending";
  kyc.rejectionReason = null;

  await kyc.save();

  await User.findByIdAndUpdate(userId, { kycVerified: false });

  res.json({
    success: true,
    message: "KYC updated successfully. Awaiting verification.",
    data: kyc,
  });
};

module.exports = {
  getMyKycStatus,
  createKyc,
  updateKyc,
};

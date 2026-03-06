const _ = require("lodash");
const { User } = require("../models/user");
const { PayoutAccount } = require("../models/payoutAccount");
const { Farmhouse } = require("../models/farmhouse");
const { KYC } = require("../models/kyc");
const { Otp } = require("../models/otp");

const registerUser = async (req, res) => {
  const { email, phone, ...rest } = req.body;
  const filter = email ? { email } : { phone };

  const existingUser = await User.findOne(filter);
  if (existingUser) {
    return res.status(400).json({ success: false, message: "Email or phone already registered." });
  }

  const verifiedOtp = await Otp.findOne({ ...filter, isVerified: true });
  if (!verifiedOtp) {
    return res.status(400).json({ success: false, message: "Email or phone not verified by OTP." });
  }

  let newUser = await User.create({ ...filter, ...rest });
  const accessToken = newUser.generateAccessToken();
  const refreshToken = await newUser.generateRefreshToken();

  await Otp.deleteOne({ _id: verifiedOtp._id });

  newUser = _.pick(newUser.toObject(), [
    "_id",
    "firstName",
    "lastName",
    "email",
    "phone",
    "roles",
    "dateOfBirth",
    "hostOnboardingStep",
  ]);

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: newUser,
    accessToken,
  });
};

const getMyProfile = async (req, res) => {
  const userId = req.user.id;

  const user = await User.findById(userId).lean();

  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  
  if (user.isHostVerified === true) {
    return res.json({
      success: true,
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        imageUrl: user.imageUrl,
        roles: user.roles,
        dateOfBirth: user.dateOfBirth,
        hostOnboardingStep: user.hostOnboardingStep,
        kycVerified: user.kycVerified,
        isHostVerified: user.isHostVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        payoutAccount: null,
        farmhouse: null,
        userKyc: null,
      },
    });
  }

  const payoutAccount = await PayoutAccount.findOne({ userId }).lean();
  const farmhouse = await Farmhouse.findOne({ ownerId: userId, isDeleted: false }).lean();
  const userKyc = await KYC.findOne({ userId }).lean();

  res.json({
    success: true,
    data: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      imageUrl: user.imageUrl,
      roles: user.roles,
      dateOfBirth: user.dateOfBirth,
      hostOnboardingStep: user.hostOnboardingStep,
      kycVerified: user.kycVerified,
      isHostVerified: user.isHostVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      payoutAccount,
      farmhouse,
      userKyc,
    },
  });
};

module.exports = {
  getMyProfile,
  registerUser,
};

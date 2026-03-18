const _ = require("lodash");
const { User } = require("../models/user");
const { PayoutAccount } = require("../models/payoutAccount");
const { Farmhouse } = require("../models/farmhouse");
const { KYC } = require("../models/kyc");

const registerUser = async (req, res) => {
  const { email, phone, ...rest } = req.body;
  const filter = email ? { email } : { phone };

  const existingUser = await User.findOne(filter);
  if (existingUser) {
    return res.status(400).json({ success: false, message: "Email or phone already registered." });
  }

  let newUser = await User.create({ ...filter, ...rest });

  const accessToken = newUser.generateAccessToken();
  const refreshToken = await newUser.generateRefreshToken();

  newUser = _.pick(newUser.toObject(), [
    "_id",
    "firstName",
    "lastName",
    "email",
    "phone",
    "roles",
    "isHostVerified",
    "dateOfBirth",
    "hostOnboardingStep",
  ]);

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    domain: ".inc1.devtunnels.ms",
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

const updateContactInfo = async (req, res) => {
  const { id: userId } = req.user;
  const { email, phone } = req.otpSession;

  if (!email && !phone) {
    return res.status(400).json({ success: false, message: "No contact info found in session token" });
  }

  const filter = email ? { email } : { phone };

  const existingUser = await User.findOne({ ...filter, _id: { $ne: userId } });
  if (existingUser) {
    return res.status(400).json({ success: false, message: "Email or phone already in use." });
  }

  const updateData = email ? { email } : { phone };

  const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true }).lean();

  res.json({
    success: true,
    message: "Contact info updated successfully",
    data: {
      id: updatedUser._id,
      firstName: updatedUser.firstName,
      lastName: updatedUser.lastName,
      email: updatedUser.email,
      phone: updatedUser.phone,
    },
  });
};

const updateProfile = async (req, res) => {
  const { id: userId } = req.user;
  const { firstName, lastName, dateOfBirth } = req.body;

  const updateData = {};

  if (firstName !== undefined) updateData.firstName = firstName.trim();
  if (lastName !== undefined) updateData.lastName = lastName.trim();
  if (dateOfBirth !== undefined) updateData.dateOfBirth = dateOfBirth;

  const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true, runValidators: true }).lean();

  if (!updatedUser) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  return res.json({
    success: true,
    message: "Profile updated successfully",
    data: {
      id: updatedUser._id,
      firstName: updatedUser.firstName,
      lastName: updatedUser.lastName,
      email: updatedUser.email,
      phone: updatedUser.phone,
      dateOfBirth: updatedUser.dateOfBirth,
    },
  });
};

module.exports = {
  getMyProfile,
  registerUser,
  updateContactInfo,
  updateProfile,
};

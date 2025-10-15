const _ = require("lodash");
const bcrypt = require("bcrypt");
const { User } = require("../models/user");
const { Otp } = require("../models/otp");

const registerUser = async (req, res) => {
  const { firstName, lastName, dateOfBirth, email, password, phone } = req.body;

  if (email && !phone) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered." });
    }

    const verifiedOtp = await Otp.findOne({ email, isVerified: true }).sort({ createdAt: -1 });;
    if (!verifiedOtp) {
      return res.status(400).json({ success: false, message: "Email not verified by OTP." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      firstName,
      lastName,
      dateOfBirth,
      email,
      password: hashedPassword,
      isVerified: true,
    });

    await Otp.deleteOne({ _id: verifiedOtp._id });

    return res.status(201).json({
      success: true,
      message: "User registered successfully via email.",
      user: {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
      },
    });
  }

  if (phone && !email) {
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Phone already registered." });
    }

    const verifiedOtp = await Otp.findOne({ phone, isVerified: true }).sort({ createdAt: -1 });;
    if (!verifiedOtp) {
      return res.status(400).json({ success: false, message: "Phone not verified by OTP." });
    }

    const newUser = await User.create({
      firstName,
      lastName,
      dateOfBirth,
      email,
      phone,
      isVerified: true,
    });

    await Otp.deleteOne({ _id: verifiedOtp._id });

    res.status(201).json({
      success: true,
      message: "User registered successfully via phone.",
      user: {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        phone: newUser.phone,
      },
    });
  }
};

const getMyProfile = async (req, res) => {
  const { id: userId } = req.user;

  const user = await User.findById(userId).select("-password -__v").lean();
  if (!user) return res.status(404).json({ success: false, message: "User not found." });

  res.json({ success: true, data: user });
};

module.exports = {
  getMyProfile,
  registerUser,
};
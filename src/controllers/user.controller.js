const _ = require("lodash");
const { User } = require("../models/user");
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
  
  newUser = _.pick(newUser.toObject(), ["_id", "firstName", "lastName", "email", "phone", "role", "dateOfBirth"]);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: newUser,
    accessToken,
    refreshToken,
  });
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
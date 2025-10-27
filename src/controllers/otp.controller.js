const { User } = require("../models/user");
const { sendOTP } = require("../services/smsService");
const { sendMail } = require("../services/mailService");
const { handleOtpRequest, handleOtpVerification } = require("../utils/otpHandler");

const sendRegisterOTP = async (req, res) => {
  const { email, phone } = req.body;
  const filter = email ? { email } : { phone };

  const user = await User.findOne(filter);
  if (user) {
    if (email && user.email === email)
      return res.status(400).json({ success: false, message: "This email is already registered. Please log in instead." });

    if (phone && user.phone === phone)
      return res.status(400).json({ success: false, message: "This phone number is already registered. Please log in instead." });
  }

  const result = await handleOtpRequest({ filter });

  if (!result.success) {
    return res.status(result.status).json({ success: false, message: result.message });
  }

  const isProd = process.env.NODE_ENV === "production";

  if (isProd && phone) await sendOTP(phone, result.otp);

  res.status(200).json({ success: true, message: "OTP sent successfully!" });
};

const sendLoginOTP = async (req, res) => {
  const { email, phone } = req.body;
  const filter = email ? { email } : { phone };

  const user = await User.findOne(filter);
  if (!user) {
    return res.status(400).json({ success: false, message: "No account found with this email or phone number. Please register first." });
  }

  const result = await handleOtpRequest({ filter });

  if (!result.success) {
    return res.status(result.status).json({ success: false, message: result.message });
  }

  const isProd = process.env.NODE_ENV === "production";

  if (isProd && phone) await sendOTP(phone, result.otp);

  res.status(200).json({ success: true, message: "OTP sent successfully!" });
};

const requestOTP = async (req, res) => {
  const { email, phone, type } = req.body;
  const filter = email ? { email } : { phone };

  const user = await User.findOne(filter);

  // REGISTER FLOW
  if (type === "register") {
    if (user) {
      if (email && user.email === email)
        return res.status(400).json({ success: false, message: "This email is already registered. Please log in instead." });

      if (phone && user.phone === phone)
        return res.status(400).json({ success: false, message: "This phone number is already registered. Please log in instead." });
    }
  }

  // LOGIN FLOW
  if (type === "login") {
    if (!user) {
      return res.status(400).json({ success: false, message: "No account found with this email or phone number. Please register first." });
    }
  }

  // Generate OTP
  const result = await handleOtpRequest({ filter });

  if (!result.success) return res.status(result.status).json({ success: false, message: result.message });
  
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && phone) await sendOTP(phone, result.otp);

  res.json({ success: true, message: `OTP sent successfully for ${type} process!` });
};

const verifyOTP = async (req, res) => {
  const { email, phone, otp } = req.body;
  const filter = email ? { email } : { phone };

  const result = await handleOtpVerification({ filter, otp });

  if (!result.success) {
    return res.status(result.status).json({ success: false, message: result.message });
  }

  res.json({ success: true, message: result.message });
};

module.exports = {
  requestOTP,
  verifyOTP,
};
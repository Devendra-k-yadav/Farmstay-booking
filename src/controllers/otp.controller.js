const { User } = require("../models/user");
const { sendOTP } = require("../services/smsService");
const { sendMail } = require("../services/mailService");
const { handleOtpRequest, handleOtpVerification } = require("../utils/otpHandler");

const requestOTP = async (req, res) => {
  const { email, phone } = req.body;
  const filter = email ? { email } : { phone };

  const user = await User.findOne(filter);

  const flowType = user ? "login" : "register";

  const result = await handleOtpRequest({ filter });

  if (!result.success) {
    return res.status(result.status).json({ success: false, message: result.message });
  }

  const isProd = process.env.NODE_ENV === "production";
  if (isProd && phone) await sendOTP(phone, result.otp);
  
  res.json({
    success: true,
    flow: flowType,
    message: `OTP sent successfully for ${flowType} process!`,
  });
};

const verifyOTP = async (req, res) => {
  const { email, phone, otp } = req.body;
  const filter = email ? { email } : { phone };

  const result = await handleOtpVerification({ filter, otp });

  if (!result.success) {
    return res.status(result.status).json({ success: false, message: result.message });
  }

  res.json({ success: true, message: result.message, sessionToken: result.sessionToken });
};

module.exports = {
  requestOTP,
  verifyOTP,
};
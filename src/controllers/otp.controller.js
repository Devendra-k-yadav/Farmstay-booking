const { handleOtpRequest, handleOtpVerification } = require("../utils/otpHandler");

const requestOTP = async (req, res) => {
  const { email, phone } = req.body;
  const filter = {};

  if (email) filter.email = email;
  if (phone) filter.phone = phone;

  const result = await handleOtpRequest({ filter });

  if (!result.success) {
    return res.status(result.status).json({ success: false, message: result.message });
  }

  const isProd = process.env.NODE_ENV === "production";

  if (isProd && phone) await sendOTP(phone, result.otp);

  res.status(200).json({ success: true, message: "OTP sent successfully!" });
};

const verifyOTP = async (req, res) => {
  const { email, phone, otp } = req.body;
  const filter = {}

  if (email) filter.email = email;
  if (phone) filter.phone = phone;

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
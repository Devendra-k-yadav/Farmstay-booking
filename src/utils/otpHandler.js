const bcrypt = require("bcrypt");
const moment = require("moment-timezone");
const { Otp } = require("../models/otp");
const { genOtp } = require("./generateOtp");

const handleOtpRequest = async ({ filter }) => {
  let otpData = await Otp.findOne(filter);
  const OTP_REQUEST_COOLDOWN = 30;

  if (otpData) {
    const blockedUntil = moment(otpData.blockedUntil);
    if (otpData.isBlocked && moment().isSameOrBefore(blockedUntil)) {
      return {
        success: false,
        status: 429,
        message: "You've been temporarily blocked due to multiple failed attempts. Please try again after a few minutes.",
      };
    }

    if (moment().diff(moment(otpData.createdAt), "seconds") < OTP_REQUEST_COOLDOWN) {
      return {
        success: false,
        status: 429,
        message: "Please wait before requesting another OTP.",
      };
    }
  }

  const otp = process.env.NODE_ENV === "production" ? genOtp() : "123456";

  await Otp.deleteOne(filter);
  otpData = new Otp({ ...filter, otp });
  otpData.otp = await bcrypt.hash(otpData.otp, 10);
  await otpData.save();

  return { success: true, otp };
}

const handleOtpVerification = async ({ filter, otp, maxAttempts = 3, blockMinutes = 10 }) => {
  const otpData = await Otp.findOne(filter);

  if (!otpData) {
    return { success: false, status: 404, message: "OTP not found. Please request a new one." };
  }

  if (otpData.isVerified) {
    return { success: false, status: 400, message: "OTP already verified." };
  }

  if (otpData.isBlocked) {
    if (moment().isBefore(otpData.blockedUntil)) {
      return {
        success: false,
        status: 429,
        message: "Too many failed attempts. Please try again later."
      };
    }

    otpData.isBlocked = false;
    otpData.attempts = 0;
  }

  const isExpired = moment().isAfter(moment(otpData.expiredAt));

  if (isExpired) {
    await Otp.deleteOne(filter);
    return {
      success: false,
      status: 410,
      message: "The OTP has expired. Please request a new one to continue."
    };
  }

  const isValidOtp = await bcrypt.compare(otp, otpData.otp);

  if (!isValidOtp) {
    otpData.attempts += 1;

    if (otpData.attempts >= maxAttempts) {
      otpData.isBlocked = true;
      otpData.blockedUntil = moment().add(blockMinutes, "minutes").toDate();
    }

    await otpData.save();

    return { success: false, status: 400, message: "Invalid OTP." };
  }

  otpData.isVerified = true;
  otpData.attempts = 0;

  await otpData.save();

  const sessionToken = otpData.generateOtpSessionToken();

  return { success: true, message: "OTP verified!", sessionToken };
};

module.exports = { handleOtpRequest, handleOtpVerification };

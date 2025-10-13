const axios = require("axios");

const sendOTP = async (MobileNo, OTP) => {
  const SMS_API_KEY = process.env.SMS_API_KEY;
  const SENDER_ID = process.env.SENDER_ID;

  const text = `Use this OTP ${OTP} for registration. -BUDCEO`;
  const url = `http://axonsms.com/api/mt/SendSMS?APIKey=${SMS_API_KEY}&senderid=${SENDER_ID}&channel=2&DCS=0&flashsms=0&number=91${MobileNo}&&text=${encodeURIComponent(
    text
  )}`;

  try {
    const response = await axios.post(url, null, {
      headers: {
        "Content-Length": "0",
      },
    });

    return response.data;
  } catch (error) {
    console.log("Error sending OTP:", error.message);
    return { status: false, message: "Failed to integrate" };
  }
}

module.exports.sendOTP = sendOTP;

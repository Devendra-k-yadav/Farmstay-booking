const axios = require("axios");
const crypto = require("crypto");

const verifyBankAccount = async (bankDetails) => {
  try {

    const ZOOP_API_KEY = process.env.ZOOP_API_KEY;
    const ZOOP_APP_ID = process.env.ZOOP_APP_ID;
    const ZOOP_BAV_URL = process.env.ZOOP_BAV_URL;

    if (!ZOOP_BAV_URL) {
      throw new Error("ZOOP_BAV_URL is missing in env");
    }

    const payload = {
      mode: "sync",
      data: {
        account_number: bankDetails.accountNumber,
        ifsc: bankDetails.ifscCode,
        consent: "Y",
        name_to_match: bankDetails.accountHolderName,
        consent_text:
          "I hereby declare my consent agreement for fetching my information via ZOOP API",
      },
      task_id: crypto.randomUUID(),
    };

    console.log("Calling Zoop API:", ZOOP_BAV_URL);

    const response = await axios.post(ZOOP_BAV_URL, payload, {
      headers: {
        "Content-Type": "application/json",
        "app-id": ZOOP_APP_ID,
        "api-key": ZOOP_API_KEY,
      },
      timeout: 10000,
    });

    return response.data;

  } catch (error) {

    console.error(
      "Zoop Bank Verification Error:",
      error.response?.data || error.message
    );

    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

module.exports = { verifyBankAccount };
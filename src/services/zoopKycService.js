const axios = require("axios");
const crypto = require("crypto");

/*
==================================
ZOOP CONFIG FROM ENV
==================================
*/

const ZOOP_URL = process.env.ZOOP_URL;
const ZOOP_APP_ID = process.env.ZOOP_APP_ID;
const ZOOP_API_KEY = process.env.ZOOP_API_KEY;

/*
==================================
DOCUMENT TYPE MAP
==================================
*/

const documentTypeMap = {
  aadhaar: "AADHAAR",
  pan: "PAN",
  passport: "PASSPORT",
  driver_license: "DRIVING_LICENSE",
};

/*
==================================
REMOVE BASE64 PREFIX
==================================
*/

const cleanBase64 = (base64) => {
  if (!base64) return null;
  return base64.replace(/^data:image\/\w+;base64,/, "");
};

/*
==================================
ZOOP KYC VERIFY FUNCTION
==================================
*/

const verifyKycWithZoop = async ({
  frontBase64,
  backBase64,
  documentType,
}) => {
  try {

    if (!ZOOP_URL) throw new Error("ZOOP_URL missing in env");
    if (!ZOOP_APP_ID) throw new Error("ZOOP_APP_ID missing in env");
    if (!ZOOP_API_KEY) throw new Error("ZOOP_API_KEY missing in env");

    const payload = {
      mode: "sync",
      task_id: crypto.randomUUID(),
      data: {
        card_front_image: cleanBase64(frontBase64),
        card_back_image: cleanBase64(backBase64),
        card_type: documentTypeMap[documentType],
        consent: "Y",
        consent_text:
          "I hereby declare my consent agreement for fetching my information via Zoop API",
      },
    };

    console.log("--------- ZOOP API REQUEST ---------");
    console.log("ZOOP_URL:", ZOOP_URL);
    console.log("Document Type:", documentType);
    console.log("Card Type Sent:", documentTypeMap[documentType]);
    console.log("Front Image Size:", frontBase64?.length);
    console.log("Back Image Size:", backBase64?.length);
    console.log("------------------------------------");

    const response = await axios.post(ZOOP_URL, payload, {
      headers: {
        "Content-Type": "application/json",
        "app-id": ZOOP_APP_ID,
        "api-key": ZOOP_API_KEY,
      },
      timeout: 20000,
    });

    console.log("--------- ZOOP API RESPONSE ---------");
    console.log(JSON.stringify(response.data, null, 2));
    console.log("-------------------------------------");

    return response.data;

  } catch (error) {

    console.error("--------- ZOOP API ERROR ---------");
    console.error(error.response?.data || error.message);
    console.log("----------------------------------");

    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};

module.exports = { verifyKycWithZoop };
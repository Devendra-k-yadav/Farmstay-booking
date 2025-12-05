const express = require("express");
const router = express.Router();

const validator = require("../middlewares/validator");
const otpController = require("../controllers/otp.controller");
const { validateRequestOTP, validateVerifyOTP } = require("../validations/otp.validation");

router.route("/request").post([validator(validateRequestOTP)], otpController.requestOTP);
router.route("/verify").post([validator(validateVerifyOTP)], otpController.verifyOTP);

module.exports = router;

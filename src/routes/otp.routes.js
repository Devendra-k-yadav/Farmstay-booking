const express = require("express");
const router = express.Router();
const validator = require("../middlewares/validator");
const otpController = require("../controllers/otp.controller");
const { validateRequestOTP, validateVerifyOTP } = require("../validations/otp.validation");

router.route("/register").post([validator(validateRequestOTP)], otpController.sendRegisterOTP);
router.route("/login").post([validator(validateRequestOTP)], otpController.sendLoginOTP);
router.route("/verify").post([validator(validateVerifyOTP)], otpController.verifyOTP);

module.exports = router;

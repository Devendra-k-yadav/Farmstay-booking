const express = require("express");
const router = express.Router();

const validator = require("../middlewares/validator");
const authenticateUser = require("../middlewares/auth");
const verifyOtpSessionToken = require("../middlewares/verifyOtpSessionToken");
const userController = require("../controllers/user.controller");
const { validateUserRegistration, validateUpdateProfile } = require("../validations/user.validation");

router.route("/me").get([authenticateUser], userController.getMyProfile);
router.route("/register").post([verifyOtpSessionToken, validator(validateUserRegistration)], userController.registerUser);
router.route("/contact").patch([authenticateUser, verifyOtpSessionToken], userController.updateContactInfo);
router.route("/profile").patch([authenticateUser, validator(validateUpdateProfile)], userController.updateProfile);

module.exports = router;

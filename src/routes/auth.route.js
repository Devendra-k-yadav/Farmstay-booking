const express = require("express");
const router = express.Router();
const validator = require("../middlewares/validator");
// const { validateAuth, validateResetPassword } = require("../validations/auth.validation");
// const { validateToken } = require("../validations/token.validation");
// const { validateEmail } = require("../validations/email.validation");
const authController = require("../controllers/auth.controller");

// router.route("/").post([validator(validateAuth)], authController.authenticateUser);
// router.route("/refresh").post([validator(validateToken)], authController.refreshToken);
// router.route("/forgot-password").post([validator(validateEmail)], authController.forgotPassword);
// router.route("/reset-password").post([validator(validateResetPassword)], authController.resetPassword);
// router.route("/logout").post([validator(validateToken)], authController.logout);

module.exports = router;

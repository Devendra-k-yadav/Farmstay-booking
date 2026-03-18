const express = require("express");
const router = express.Router();

const validator = require("../middlewares/validator");
const { validateAuth } = require("../validations/auth.validation");
const authController = require("../controllers/auth.controller");

router.route("/").post([validator(validateAuth)], authController.authenticateUser);
router.route("/refresh").post(authController.refreshToken);
router.route("/logout").post(authController.logout);

module.exports = router;

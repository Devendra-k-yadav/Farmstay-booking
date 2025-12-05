const express = require("express");
const router = express.Router();

const validator = require("../middlewares/validator");
const authenticateUser = require("../middlewares/auth");
const { validateUserRegistration } = require("../validations/user.validation");
const userController = require("../controllers/user.controller");

router.route("/me").get([authenticateUser], userController.getMyProfile);
router.route("/register").post([validator(validateUserRegistration)], userController.registerUser);

module.exports = router;

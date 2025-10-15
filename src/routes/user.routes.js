const express = require("express");
const router = express.Router();
const validator = require("../middlewares/validator");
const authenticateUser = require("../middlewares/auth");
const { validateRegisterUser } = require("../validations/user.validation");
const userController = require("../controllers/user.controller");
const authorizeRole = require("../middlewares/authorizeRole");

router.route("/me").get([authenticateUser], userController.getMyProfile);
router.route("/").post([validator(validateRegisterUser)], userController.registerUser);

module.exports = router;

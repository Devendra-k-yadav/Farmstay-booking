const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const authenticateUser = require("../middlewares/auth");

router.route("/me").get([authenticateUser], userController.getUserProfile);

module.exports = router;

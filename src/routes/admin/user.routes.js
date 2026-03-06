const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const userController = require("../../controllers/admin/user.controller");

router.route("/me").get([authenticateUser, authorizeRole("admin", "sub-admin")], userController.getMyProfile);

module.exports = router;

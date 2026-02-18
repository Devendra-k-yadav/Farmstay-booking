const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const validateMongoId = require("../../middlewares/validateMongoId");
const validator = require("../../middlewares/validator");
const { validatePayoutStatusUpdate } = require("../../validations/payout.account.validation");
const adminPayoutController = require("../../controllers/admin/payout.controller");

router.get("/", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission()], adminPayoutController.getPayoutList);
router.get("/:userId", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission(), validateMongoId("userId")], adminPayoutController.getPayoutDetails);
router.patch("/:userId/status", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission(), validateMongoId("userId"), validator(validatePayoutStatusUpdate)], adminPayoutController.updatePayoutStatus);

module.exports = router;

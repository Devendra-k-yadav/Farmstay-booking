const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const validator = require("../../middlewares/validator");
const adminKycController = require("../../controllers/admin/kyc.controller");
const { validateUpdateKycByAdmin } = require("../../validations/kyc.validation");

router.get("/", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission()], adminKycController.getKycsList);
router.get("/:userId", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission(), validateMongoId("userId")], adminKycController.getKycDetails);
router.patch("/:userId/status", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission(), validateMongoId("userId"), validator(validateUpdateKycByAdmin)], adminKycController.updateKycStatus);

module.exports = router;

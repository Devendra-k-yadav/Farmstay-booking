const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");
const authorizeRole = require("../../middlewares/authorizeRole");
const validator = require("../../middlewares/validator");
const adminKycController = require("../../controllers/admin/kyc.controller");
const { validateUpdateKycByAdmin } = require("../../validations/kyc.validation");

router.get("/", [authenticateUser, authorizeRole("admin")], adminKycController.getKycsList);
router.get("/:userId", [authenticateUser, authorizeRole("admin"), validateMongoId("userId")], adminKycController.getKycDetails);
router.patch("/:userId/status", [authenticateUser, authorizeRole("admin"), validateMongoId("userId"), validator(validateUpdateKycByAdmin)], adminKycController.updateKycStatus);

module.exports = router;

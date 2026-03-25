const express = require("express");
const multer = require("multer");
const router = express.Router();

const validator = require("../../middlewares/validator");
const authenticateUser = require("../../middlewares/auth");
const fileFilter = require("../../middlewares/fileFilter");
const kycController = require("../../controllers/host/kyc.controller");
const { sizeToBytes } = require("../../utils/sizeUtils");
const {
  validateCreateKyc,
  validateUpdateKyc,
} = require("../../validations/kyc.validation");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: sizeToBytes(5, "MB"), files: 20 },
});

const kycUpload = upload.fields([
  { name: "frontImage", maxCount: 1 },
  { name: "backImage", maxCount: 1 },
  { name: "panImage", maxCount: 1 },   // ✅ ADD THIS
  { name: "selfie", maxCount: 1 },     // ✅ ADD THIS
]);

router
  .route("/status")
  .get([authenticateUser], kycController.getMyKycStatus);
router
  .route("/submit")
  .post([authenticateUser, kycUpload, validator(validateCreateKyc)], kycController.createKyc);
router
  .route("/update")
  .patch([authenticateUser, kycUpload, validator(validateUpdateKyc)], kycController.updateKyc);

module.exports = router;

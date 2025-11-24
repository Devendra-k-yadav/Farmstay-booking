const express = require("express");
const multer = require("multer");
const router = express.Router();
const validator = require("../middlewares/validator");
const authenticateUser = require("../middlewares/auth");
const fileFilter = require("../middlewares/fileFilter");
const userKycController = require("../controllers/user.kyc.controller");
const { sizeToBytes } = require("../utils/sizeUtils");
const {
  validateCreateKyc,
  validateUpdateKyc,
} = require("../validations/user.kyc.validation");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: sizeToBytes(5, "MB"), files: 20 },
});

const kycUpload = upload.fields([
  { name: "frontImage", maxCount: 1 },
  { name: "backImage", maxCount: 1 },
]);

router
  .route("/status")
  .get([authenticateUser], userKycController.getMyKycStatus);
router
  .route("/submit")
  .post([authenticateUser, kycUpload, validator(validateCreateKyc)], userKycController.createKyc);
router
  .route("/update")
  .patch([authenticateUser, kycUpload, validator(validateUpdateKyc)], userKycController.updateKyc);

module.exports = router;

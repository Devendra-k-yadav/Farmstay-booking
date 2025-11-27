const express = require("express");
const router = express.Router();
const validator = require("../../middlewares/validator");
const validateMongoId = require("../../middlewares/validateMongoId");
const authenticateUser = require("../../middlewares/auth");
const accountController = require("../../controllers/host/account.controller");
const {
  validateCreateHostAccount,
  validateUpdateHostAccount
} = require("../../validations/host.account.validation");

router
  .route("/")
  .post([authenticateUser, validator(validateCreateHostAccount)], accountController.createHostAccount);
router
  .route("/:id")
  .patch([authenticateUser, validateMongoId(), validator(validateUpdateHostAccount)], accountController.updateHostAccount);

module.exports = router;

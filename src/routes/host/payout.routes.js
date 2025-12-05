const express = require("express");
const router = express.Router();

const validator = require("../../middlewares/validator");
const validateMongoId = require("../../middlewares/validateMongoId");
const authenticateUser = require("../../middlewares/auth");
const payoutController = require("../../controllers/host/payout.controller");
const {
  validateCreatePayout,
  validateUpdatePayout
} = require("../../validations/payout.account.validation");

router
  .route("/")
  .post([authenticateUser, validator(validateCreatePayout)], payoutController.createPayoutAccount);
router
  .route("/:id")
  .patch([authenticateUser, validateMongoId(), validator(validateUpdatePayout)], payoutController.updatePayoutAccount);

module.exports = router;

const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const { getOnboardingStatus } = require("../../controllers/host/onboarding.controller");

router.get(
  "/status",
  authenticateUser,
  getOnboardingStatus
);

module.exports = router;
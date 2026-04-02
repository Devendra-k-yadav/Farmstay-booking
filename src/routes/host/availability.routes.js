
const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");

const controller = require("../../controllers/host/availability.controller");

// SET
router.patch(
  "/:id",
  [authenticateUser, validateMongoId()],
  controller.setAvailability
);

// RANGE
router.post(
  "/:id/range",
  [authenticateUser, validateMongoId()],
  controller.setAvailabilityRange
);

// BLOCK
router.post(
  "/:id/block",
  [authenticateUser, validateMongoId()],
  controller.blockDates
);

// UNBLOCK
router.post(
  "/:id/unblock",
  [authenticateUser, validateMongoId()],
  controller.unblockDates
);

// GET
router.get(
  "/:id/calendar",
  [authenticateUser, validateMongoId()],
  controller.getAvailabilityCalendar
);

module.exports = router;
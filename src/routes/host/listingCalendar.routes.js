const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");

const controller = require("../../controllers/host/listingCalendar.controller");

// SET
router.patch(
  "/:id",
  [authenticateUser, validateMongoId()],
  controller.setListingCalendar
);

// RANGE
router.post(
  "/:id/range",
  [authenticateUser, validateMongoId()],
  controller.setListingCalendarRange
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
  controller.getListingCalendarData
);

module.exports = router;
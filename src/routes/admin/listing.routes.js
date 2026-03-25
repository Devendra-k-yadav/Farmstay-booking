const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const validateMongoId = require("../../middlewares/validateMongoId");
const validator = require("../../middlewares/validator");

const controller = require("../../controllers/admin/listing.controller");

// (optional) create this validation file like farmhouse
const { validateListingStatusUpdate } = require("../../validations/listing.validation");


// ================= LIST =================
router.get(
  "/",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
  ],
  controller.getListingList
);


// ================= DETAILS =================
router.get(
  "/:listingId",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
    validateMongoId("listingId"),
  ],
  controller.getListingDetails
);


// ================= APPROVE / REJECT =================
router.patch(
  "/:listingId/status",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
    validateMongoId("listingId"),
     validator((body) => validateListingStatusUpdate.validate(body)), // optional but recommended
  ],
  controller.updateListingStatus
);

module.exports = router;
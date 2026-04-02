const express = require("express");
const multer = require("multer");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");

const controller = require("../../controllers/host/listing.controller");

const storage = multer.memoryStorage();
const upload = multer({ storage });

// ================= CREATE =================
router
  .route("/")
  .post([authenticateUser], controller.createListing);

// ================= GET MY LISTINGS =================
router
  .route("/mine")
  .get([authenticateUser], controller.getMyFarmhouseListings);

// ================= STEP UPDATE =================
router.patch(
  "/:id/step/:stepName",
  [authenticateUser, validateMongoId()],
  controller.updateListingStep
);

// ================= PHOTOS =================

// Upload photos
router
  .route("/:id/photos")
  .post(
    [authenticateUser, validateMongoId(), upload.array("photos")],
    controller.uploadPhotos
  );

// Delete photo
router
  .route("/:id/photos/:photoId")
  .delete(
    [authenticateUser, validateMongoId()],
    controller.deletePhoto
  );

// Set cover photo
router
  .route("/:id/photos/:photoId/cover")
  .patch(
    [authenticateUser, validateMongoId()],
    controller.setCoverPhoto
  );

// ================= PROGRESS =================
router
  .route("/:id/progress")
  .get(
    [authenticateUser, validateMongoId()],
    controller.getListingProgress
  );

// ================= REVIEW =================
router
  .route("/:id/review")
  .get(
    [authenticateUser, validateMongoId()],
    controller.getListingReview
  );

// ================= SUBMIT =================
router
  .route("/:id/submit")
  .patch(
    [authenticateUser, validateMongoId()],
    controller.submitListing
  );

// ================= DELETE =================
router
  .route("/:id")
  .delete(
    [authenticateUser, validateMongoId()],
    controller.deleteFarmhouseListing
  );

module.exports = router;
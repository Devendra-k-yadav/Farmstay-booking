const express = require("express");
const multer = require("multer");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");

const controller = require("../../controllers/host/listing.controller");

const storage = multer.memoryStorage();
const upload = multer({ storage });

// CREATE & FETCH
router
  .route("/")
  .post([authenticateUser], controller.createListing);

router
  .route("/mine")
  .get([authenticateUser], controller.getMyFarmhouseListings);

// STEP UPDATE (used in stepper flow)
router.patch(
  "/:id/step/:stepName",
  [authenticateUser, validateMongoId()],
  controller.updateListingStep
);

// PHOTOS
router
  .route("/:id/photos")
  .post(
    [authenticateUser, validateMongoId(), upload.array("photos")],
    controller.uploadPhotos
  );

router
  .route("/:id/photos/:photoId")
  .delete(
    [authenticateUser, validateMongoId()],
    controller.deletePhoto
  );

router
  .route("/:id/photos/:photoId/cover")
  .patch(
    [authenticateUser, validateMongoId()],
    controller.setCoverPhoto
  );

// AVAILABILITY
router
  .route("/:id/availability")
  .patch(
    [authenticateUser, validateMongoId()],
    controller.setAvailability
  );

// PROGRESS
router
  .route("/:id/progress")
  .get(
    [authenticateUser, validateMongoId()],
    controller.getListingProgress
  );

  // REVIEW
  router
  .route("/:id/review")
  .get(
    [authenticateUser, validateMongoId()],
    controller.getListingReview
  );
  
// SUBMIT
router
  .route("/:id/submit")
  .patch(
    [authenticateUser, validateMongoId()],
    controller.submitListing
  );

// DELETE
router
  .route("/:id")
  .delete(
    [authenticateUser, validateMongoId()],
    controller.deleteFarmhouseListing
  );

module.exports = router;
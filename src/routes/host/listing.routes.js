const express = require("express");
const multer = require("multer");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");

const controller = require("../../controllers/host/listing.controller");

const storage = multer.memoryStorage();
const upload = multer({ storage });

router
  .route("/")
  .post([authenticateUser], controller.createListing);

router
  .route("/mine")
  .get([authenticateUser], controller.getMyFarmhouseListings);

router
  .route("/:id")
  .patch([authenticateUser, validateMongoId()], controller.updateListing)
  .delete([authenticateUser, validateMongoId()], controller.deleteFarmhouseListing);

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

router
  .route("/:id/availability")
  .patch(
    [authenticateUser, validateMongoId()],
    controller.setAvailability
  );

router
  .route("/:id/progress")
  .get(
    [authenticateUser, validateMongoId()],
    controller.getListingProgress
  );

router
  .route("/:id/submit")
  .patch(
    [authenticateUser, validateMongoId()],
    controller.submitListing
  );

module.exports = router;
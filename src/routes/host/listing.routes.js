const express = require("express");
const multer = require("multer");
const router = express.Router();

const controller = require("../../controllers/host/listing.controller");
const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");

const upload = multer({ storage: multer.memoryStorage() });

router.post("/", authenticateUser, controller.createListing);

router.get(
  "/mine",
  authenticateUser,
  controller.getMyFarmhouseListings
);

router.patch("/:id",
  authenticateUser,
  validateMongoId(),
  controller.updateListing
);

router.post(
  "/:id/photos",
  authenticateUser,
  validateMongoId(),
  upload.array("photos"),
  controller.uploadPhotos
);

router.delete(
  "/:id/photos/:photoId",
  authenticateUser,
  validateMongoId(),
  controller.deletePhoto
);

router.patch(
  "/:id/photos/:photoId/cover",
  authenticateUser,
  validateMongoId(),
  controller.setCoverPhoto
);

router.patch("/:id/submit",
  authenticateUser,
  validateMongoId(),
  controller.submitListing
);

router.delete(
  "/:id",
  authenticateUser,
  validateMongoId(),
  controller.deleteFarmhouseListing
);

module.exports = router;
const express = require("express");
const multer = require("multer");
const router = express.Router();

const validator = require("../../middlewares/validator");
const authenticateUser = require("../../middlewares/auth");
const normalizeFieldsToArray = require("../../middlewares/normalize");
const validateMongoId = require("../../middlewares/validateMongoId");
const validateStep = require("../../middlewares/validateStep");
const validateMongoIds = require("../../middlewares/validateMongoIds");
const farmhouseController = require("../../controllers/host/farmhouse.controller");
const fileFilter = require("../../middlewares/fileFilter");
const { sizeToBytes } = require("../../utils/sizeUtils");
const { validateFarmhouseImageId, stepImagesSchema, reorderImagesSchema } = require("../../validations/farmhouse.validation");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: sizeToBytes(10, "MB"), files: 20 },
});

router.route("/mine").get([authenticateUser], farmhouseController.getMyFarmhouses)

router.route("/").post([authenticateUser], farmhouseController.createDraft);

router
  .route("/:id/step/:stepName")
  .patch([authenticateUser, validateMongoId(), validateStep], farmhouseController.updateStep);

router
  .route("/:id/images")
  .patch([authenticateUser, validateMongoId(), upload.fields([{ name: "images", maxCount: 20 }]), normalizeFieldsToArray(["categories", "labels"]), validator(stepImagesSchema)], farmhouseController.addImages)
  .delete([authenticateUser, validateMongoId(), validateMongoIds("imageIds")], farmhouseController.removeImages);

router
  .route("/:id/images/cover")
  .patch([authenticateUser, validateMongoId(), validator(validateFarmhouseImageId)], farmhouseController.setCoverImage);

router
  .route("/:id/images/order")
  .patch([authenticateUser, validateMongoId(), validator(reorderImagesSchema)], farmhouseController.reorderImages);

router
  .route("/:id/submit")
  .post([authenticateUser, validateMongoId()], farmhouseController.submitForReview);

router.route("/:id")
  .delete([authenticateUser, validateMongoId()], farmhouseController.deleteFarmhouse);


  router.patch(
  "/:id/submit",
  [authenticateUser, validateMongoId()],
  farmhouseController.submitFarmhouse
);
module.exports = router;

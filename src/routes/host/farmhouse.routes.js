const express = require("express");
const multer = require("multer");
const router = express.Router();

const validator = require("../../middlewares/validator");
const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");
const validateStep = require("../../middlewares/validateStep");
const validateMongoIds = require("../../middlewares/validateMongoIds");
const farmhouseController = require("../../controllers/host/farmhouse.controller");
const fileFilter = require("../../middlewares/fileFilter");
const { sizeToBytes } = require("../../utils/sizeUtils");
const {
  validateFarmhouseImageId,
  stepPropertyDetailsSchema,
  updateFarmhouseSchema,
} = require("../../validations/farmhouse.validation");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: sizeToBytes(10, "MB"), files: 20 },
});


router
  .route("/")
  .post([authenticateUser, validator(stepPropertyDetailsSchema)], farmhouseController.createDraft);

router
  .route("/:id/step/:stepName")
  .patch([authenticateUser, validateMongoId(), validateStep], farmhouseController.updateStep);

router
  .route("/:id/images")
  .patch([authenticateUser, validateMongoId(), upload.fields([{ name: "images", maxCount: 20 }])], farmhouseController.addFarmhouseImages)
  .delete([authenticateUser, validateMongoId(), validateMongoIds("imageIds")], farmhouseController.removeFarmhouseImages);

router
  .route("/:id/images/primary")
  .patch([authenticateUser, validateMongoId(), validator(validateFarmhouseImageId)], farmhouseController.setPrimaryFarmhouseImage);

router
  .route("/:id/submit")
  .post([authenticateUser, validateMongoId()], farmhouseController.submitForReview);

router.route("/:id")
  .patch([authenticateUser, validateMongoId(), validator(updateFarmhouseSchema)], farmhouseController.updateFarmhouse)
  .delete([authenticateUser, validateMongoId()], farmhouseController.deleteFarmhouse);

router.route("/mine").get([authenticateUser], farmhouseController.getMyFarmhouses)


module.exports = router;

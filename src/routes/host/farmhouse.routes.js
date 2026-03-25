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
  validateFarmhouseUpdate,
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

// Create draft (property_details)
router.post("/", authenticateUser, validator(stepPropertyDetailsSchema), farmhouseController.createDraft);
router.patch("/:id/step/:stepName", authenticateUser, validateMongoId(), validateStep, farmhouseController.updateStep);
router.patch(
  "/:id/images",
  authenticateUser,
  validateMongoId(),
  upload.fields([
    { name: "images", maxCount: 20 },
  ]),
  farmhouseController.uploadImages,
);
router.post("/:id/submit", authenticateUser, validateMongoId(), farmhouseController.submitForReview);

// ==================== UPDATE ====================
router.patch(
"/:id",
  authenticateUser,
  validateMongoId(),
  validator(updateFarmhouseSchema),
  farmhouseController.updateFarmhouse
);

router.route("/:id/images")
  .delete([authenticateUser, validateMongoId(), validateMongoIds("imageIds")], farmhouseController.removeFarmhouseImages);

router.route("/:id/images/primary")
  .patch([authenticateUser, validateMongoId(), validator(validateFarmhouseImageId)], farmhouseController.setPrimaryFarmhouseImage);

router.route("/mine")
  .get([authenticateUser], farmhouseController.getMyFarmhouses)

router.route("/:id")
  .patch([authenticateUser, validateMongoId(), validator(validateFarmhouseUpdate)], farmhouseController.updateFarmhouse)
  .delete([authenticateUser, validateMongoId()], farmhouseController.deleteFarmhouse);


module.exports = router;

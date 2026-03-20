const express = require("express");
const multer = require("multer");
const router = express.Router();

const validator = require("../../middlewares/validator");
const authenticateUser = require("../../middlewares/auth");
const validateMongoId = require("../../middlewares/validateMongoId");
const validateMongoIds = require("../../middlewares/validateMongoIds");
const farmhouseController = require("../../controllers/host/farmhouse.controller");
const fileFilter = require("../../middlewares/fileFilter");
const { sizeToBytes } = require("../../utils/sizeUtils");
const {
  validateFarmhouseStep1,
  validateFarmhouseStep2,
  validateFarmhouseCreate,
  validateFarmhouseUpdate,
  validateFarmhouseImageId,
} = require("../../validations/farmhouse.validation");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: sizeToBytes(10, "MB"), files: 20 },
});

router.route("/step1")
  .post([authenticateUser, validator(validateFarmhouseStep1)], farmhouseController.farmhouseStep1);

router.route("/:id/step2")
  .patch([authenticateUser, validateMongoId(), upload.array("images"), validator(validateFarmhouseStep2)], farmhouseController.farmhouseStep2);

router.route("/:id/images")
  .post([authenticateUser, validateMongoId(), upload.array("images")], farmhouseController.addFarmhouseImages)
  .delete([authenticateUser, validateMongoId(), validateMongoIds("imageIds")], farmhouseController.removeFarmhouseImages);

router.route("/:id/images/primary")
  .patch([authenticateUser, validateMongoId(), validator(validateFarmhouseImageId)], farmhouseController.setPrimaryFarmhouseImage);

router.route("/mine")
  .get([authenticateUser], farmhouseController.getMyFarmhouses)

router.route("/:id")
  .patch([authenticateUser, validateMongoId(), validator(validateFarmhouseUpdate)], farmhouseController.updateFarmhouse)
  .delete([authenticateUser, validateMongoId()], farmhouseController.deleteFarmhouse);

router.route("/")
  .post([authenticateUser, upload.array("images"), validator(validateFarmhouseCreate)], farmhouseController.createFarmhouse);

  router.patch(
  "/:id/submit",
  [authenticateUser, validateMongoId()],
  farmhouseController.submitFarmhouse
);
module.exports = router;

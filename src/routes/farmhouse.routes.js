const express = require("express");
const multer = require("multer");
const router = express.Router();
const validator = require("../middlewares/validator");
const authenticateUser = require("../middlewares/auth");
const validateMongoId = require("../middlewares/validateMongoId");
const { validateFarmhouse, validateUpdateFarmhouse } = require("../validations/farmhouse.validation");
const farmhouseController = require("../controllers/farmhouse.controller");
const fileFilter = require("../middlewares/imageFileFilter");
const { sizeToBytes } = require("../utils/sizeUtils");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: sizeToBytes(5, "MB"), files: 20 },
});

router.route("/")
  .post([authenticateUser, upload.array("images"), validator(validateFarmhouse)], farmhouseController.createFarmhouse);

router.route("/mine")
  .get([authenticateUser], farmhouseController.getMyFarmhouses);

router.route("/:id")
  .patch([authenticateUser, validateMongoId(), validator(validateUpdateFarmhouse)], farmhouseController.updateFarmhouse)
  .delete([authenticateUser, validateMongoId()], farmhouseController.deleteFarmhouse);

module.exports = router;

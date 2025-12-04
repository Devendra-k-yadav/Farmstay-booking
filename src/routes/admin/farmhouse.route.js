const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const validateMongoId = require("../../middlewares/validateMongoId");
const validator = require("../../middlewares/validator");
const farmhouseController = require("../../controllers/admin/farmhouse.controller");
const { validateFarmhouseStatusUpdate } = require("../../validations/admin.farmhouse.validation");

router.get(
  "/",
  [authenticateUser, authorizeRole("admin")],
  farmhouseController.getFarmhouseList
);

router.get(
  "/:farmhouseId",
  [authenticateUser, authorizeRole("admin"), validateMongoId("farmhouseId")],
  farmhouseController.getFarmhouseDetails
);

router.patch(
  "/:farmhouseId/status",
  [
    authenticateUser,
    authorizeRole("admin"),
    validateMongoId("farmhouseId"),
    validator(validateFarmhouseStatusUpdate),
  ],
  farmhouseController.updateFarmhouseStatus
);

module.exports = router;

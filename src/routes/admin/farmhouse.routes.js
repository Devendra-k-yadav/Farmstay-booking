const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const validateMongoId = require("../../middlewares/validateMongoId");
const validator = require("../../middlewares/validator");
const farmhouseController = require("../../controllers/admin/farmhouse.controller");
const { validateFarmhouseStatusUpdate } = require("../../validations/farmhouse.validation");

router.get("/", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission()], farmhouseController.getFarmhouseList);
router.get("/:farmhouseId", [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission(), validateMongoId("farmhouseId")], farmhouseController.getFarmhouseDetails);
router.patch("/:farmhouseId/status", [ authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission(), validateMongoId("farmhouseId"), validator(validateFarmhouseStatusUpdate)], farmhouseController.updateFarmhouseStatus);

module.exports = router;

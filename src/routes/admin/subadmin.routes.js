const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const validator = require("../../middlewares/validator");
const { validateCreateSubUser } = require("../../validations/user.validation");
const subAdminController = require("../../controllers/admin/subadmin.controller");

router.post("/", [authenticateUser, authorizeRole("admin"), validator(validateCreateSubUser)], subAdminController.createSubAdmin);

module.exports = router;

const router = require("express").Router();
const authenticateUser = require("../middlewares/auth");
const authorizeRole = require("../middlewares/authorizeRole");
const validateMongoId = require("../middlewares/validateMongoId");
const validator = require("../middlewares/validator");
const permissionsController = require("../controllers/permission.master.controller");
const { validatePermissionAssignment } = require("../validations/permission.validation");

router.get("/", [authenticateUser, authorizeRole("host", "admin")], permissionsController.getAllPermissionModules);
router.get("/:id", [authenticateUser, authorizeRole("host", "admin"), validateMongoId()], permissionsController.getPermissionModuleById);
router.patch("/assign", [authenticateUser, authorizeRole("host", "admin"), validator(validatePermissionAssignment)], permissionsController.assignPermissions);

module.exports = router;

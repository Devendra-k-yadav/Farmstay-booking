const router = require("express").Router();
const authenticateUser = require("../middlewares/auth");
const authorizeRole = require("../middlewares/authorizeRole");
const validateMongoId = require("../middlewares/validateMongoId");
const permissionsController = require("../controllers/permission.master.controller");

router.get("/", [authenticateUser, authorizeRole("host", "admin", "sub-host", "sub-admin")], permissionsController.getAllPermissionModules);
router.get("/:id", [authenticateUser, authorizeRole("host", "admin", "sub-host", "sub-admin"), validateMongoId()], permissionsController.getPermissionModuleById);

module.exports = router;

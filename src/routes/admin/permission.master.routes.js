const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const validator = require("../../middlewares/validator");
const authorizeRole = require("../../middlewares/authorizeRole");
const validateMongoId = require("../../middlewares/validateMongoId");
const permissionsController = require("../../controllers/admin/permission.master.controller");
const {
  validateCreatePermission,
  validateUpdatePermission,
  validatePermissionUpdate,
} = require("../../validations/permission.validation");


router
  .route("/")
  .get([authenticateUser, authorizeRole("admin")], permissionsController.getAllPermissionModules)
  .post([authenticateUser, authorizeRole("admin"), validator(validateCreatePermission)], permissionsController.createPermissionModule);

router
  .route("/assign")
  .patch([authenticateUser, authorizeRole("host", "admin"), validator(validatePermissionUpdate)], permissionsController.assignPermissions);

router
  .route("/:id")
  .get([authenticateUser, authorizeRole("admin"), validateMongoId()], permissionsController.getPermissionModuleById)
  .patch([authenticateUser, authorizeRole("admin"), validateMongoId(), validator(validateUpdatePermission)], permissionsController.updatePermissionModule)
  .delete([authenticateUser, authorizeRole("admin"), validateMongoId()], permissionsController.deletePermissionModule);


module.exports = router;

const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const validator = require("../../middlewares/validator");
const authorizeRole = require("../../middlewares/authorizeRole");
const validateMongoId = require("../../middlewares/validateMongoId");
const permissionsController = require("../../controllers/admin/permission.master.controller");
const {
  validateCreatePermission,
  validateUpdatePermission,
} = require("../../validations/permission.validation");

router.route("/").post([authenticateUser, authorizeRole("admin"), validator(validateCreatePermission)], permissionsController.createPermissionModule);

router
  .route("/:id")
  .patch([authenticateUser, authorizeRole("admin"), validateMongoId(), validator(validateUpdatePermission)], permissionsController.updatePermissionModule)
  .delete([authenticateUser, authorizeRole("admin"), validateMongoId()], permissionsController.deletePermissionModule);

module.exports = router;
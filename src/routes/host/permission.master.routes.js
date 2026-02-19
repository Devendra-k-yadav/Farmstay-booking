const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const validateMongoId = require("../../middlewares/validateMongoId");
const validator = require("../../middlewares/validator");
const permissionsController = require("../../controllers/host/permission.master.controller");
const { validatePermissionUpdate } = require("../../validations/permission.validation");


router.route("/")
  .get([authenticateUser, authorizeRole("host")], permissionsController.getAllPermissionModules);

router.route("/update")
  .patch([authenticateUser, authorizeRole("host"), validator(validatePermissionUpdate)], permissionsController.updatePermissions);

router.route("/:id")
  .get([authenticateUser, authorizeRole("host"), validateMongoId()], permissionsController.getPermissionModuleById);


module.exports = router;

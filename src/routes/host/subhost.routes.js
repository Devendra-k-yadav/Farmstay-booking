const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const validator = require("../../middlewares/validator");
const { validateCreateSubUser } = require("../../validations/user.validation");
const subHostController = require("../../controllers/host/subhost.controller");

router.post("/", [authenticateUser, authorizeRole("host"), validator(validateCreateSubUser)], subHostController.createSubHost);

module.exports = router;

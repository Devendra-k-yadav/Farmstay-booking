const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const farmhouseBookingController = require("../../controllers/admin/farmhouse.booking.controller");

router.route("/").get([authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission()], farmhouseBookingController.getAllBookings)

module.exports = router;

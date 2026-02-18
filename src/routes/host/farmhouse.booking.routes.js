const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const farmhouseBookingController = require("../../controllers/host/farmhouse.booking.controller");

router.route("/").get([authenticateUser, authorizeRole("host", "sub-host"), authorizePermission()], farmhouseBookingController.getHostBookings)

module.exports = router;

const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizePermission = require("../../middlewares/authorizePermission");
const farmhouseBookingController = require("../../controllers/host/farmhouse.booking.controller");

router.route("/").get([authenticateUser, authorizePermission("host")], farmhouseBookingController.getHostBookings)

module.exports = router;

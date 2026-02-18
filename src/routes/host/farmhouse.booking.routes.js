const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizeHostPermission = require("../../middlewares/authorizeHostPermission");
const farmhouseBookingController = require("../../controllers/host/farmhouse.booking.controller");

router.route("/").get([authenticateUser, authorizeHostPermission("host")], farmhouseBookingController.getHostBookings)

module.exports = router;

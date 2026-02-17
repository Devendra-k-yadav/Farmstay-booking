const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizePermission = require("../../middlewares/authorizePermission");
const farmhouseBookingController = require("../../controllers/admin/farmhouse.booking.controller");

router.route("/").get([authenticateUser, authorizePermission("admin")], farmhouseBookingController.getAllBookings)

module.exports = router;

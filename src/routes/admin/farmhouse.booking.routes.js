const router = require("express").Router();
const authenticateUser = require("../../middlewares/auth");
const authorizeAdminPermission = require("../../middlewares/authorizeAdminPermission");
const farmhouseBookingController = require("../../controllers/admin/farmhouse.booking.controller");

router.route("/").get([authenticateUser, authorizeAdminPermission("admin")], farmhouseBookingController.getAllBookings)

module.exports = router;

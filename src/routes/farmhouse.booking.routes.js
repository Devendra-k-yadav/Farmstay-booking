const router = require("express").Router();
const authenticateUser = require("../middlewares/auth");
const validator = require("../middlewares/validator");
const farmhouseBookingController = require("../controllers/farmhouse.booking.controller");
const { validateCreateBooking } = require("../validations/farmhouse.booking.validation");

router.route("/search")
  .get(farmhouseBookingController.searchAvailability);

router.route("/")
  .post([authenticateUser, validator(validateCreateBooking)], farmhouseBookingController.createBooking);

router.route("/me")
  .get([authenticateUser], farmhouseBookingController.getMyBookings)

module.exports = router;

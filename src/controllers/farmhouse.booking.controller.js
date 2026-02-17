const { Farmhouse } = require("../models/farmhouse");
const { FarmhouseBooking } = require("../models/farmhouseBooking");
const moment = require("moment-timezone");
const TIME_ZONE = "Asia/Kolkata";


const createBooking = async (req, res) => {
  const { id: userId } = req.user;
  const { farmhouseId, checkIn, checkOut, guests, specialRequests } = req.body;

  const checkInDate = moment.tz(checkIn, TIME_ZONE).startOf("day");
  const checkOutDate = moment.tz(checkOut, TIME_ZONE).startOf("day");

  if (!checkInDate.isValid() || !checkOutDate.isValid()) {
    return res.status(400).json({ success: false, message: "Invalid dates" });
  }

  if (!checkOutDate.isAfter(checkInDate)) {
    return res.status(400).json({
      success: false,
      message: "Check-out must be after check-in",
    });
  }

  const checkInUTC = checkInDate.toDate();
  const checkOutUTC = checkOutDate.toDate();

  const overlappingBooking = await FarmhouseBooking.findOne({
    farmhouseId,
    status: { $in: ["pending", "confirmed"] },
    checkIn: { $lt: checkOutUTC },
    checkOut: { $gt: checkInUTC },
  });

  if (overlappingBooking) {
    return res.status(400).json({
      success: false,
      message: "Selected dates are already booked",
    });
  }

  const nights = checkOutDate.diff(checkInDate, "days");

  const farmhouse = await Farmhouse.findById(farmhouseId);
  if (!farmhouse || farmhouse.status !== "active") {
    return res.status(404).json({
      success: false,
      message: "Farmhouse not available",
    });
  }

  const totalPrice = nights * farmhouse.pricePerNight;

  const booking = await FarmhouseBooking.create({
    userId,
    farmhouseId,
    checkIn: checkInUTC,
    checkOut: checkOutUTC,
    nights,
    pricePerNight: farmhouse.pricePerNight,
    totalPrice,
    finalAmount: totalPrice,
    paymentStatus: "paid",
    status: "confirmed",
    guests,
    specialRequests,
  });

  res.status(201).json({
    success: true,
    message: "Booking confirmed successfully",
    data: booking,
  });
};

const getMyBookings = async (req, res) => {
  const { id: userId } = req.user;
  const { status, fromDate, toDate } = req.query;

  const filters = {
    userId,
    isDeleted: false,
  };

  if (status) {
    filters.status = status;
  }

  if (fromDate && toDate) {
    const start = moment(fromDate).startOf("day").toDate();
    const end = moment(toDate).endOf("day").toDate();

    filters.$and = [{ checkIn: { $lt: end } }, { checkOut: { $gt: start } }];
  }

  let bookings = await FarmhouseBooking.find(filters)
    .populate("farmhouseId")
    .sort({ createdAt: -1 })
    .lean();

  bookings = bookings.map(({ farmhouseId, ...rest }) => ({
    ...rest,
    farmhouseDetails: farmhouseId,
  }));

  res.json({
    success: true,
    data: bookings,
  });
};


module.exports = {
  createBooking,
  getMyBookings
};

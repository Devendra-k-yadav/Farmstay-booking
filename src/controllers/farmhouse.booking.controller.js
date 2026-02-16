const { Farmhouse } = require("../models/farmhouse");
const { FarmhouseBooking } = require("../models/farmhouseBooking");
const moment = require("moment-timezone");

const createFarmhouseBooking = async (req, res) => {
  const { farmhouseId, checkIn, checkOut } = req.body;
  const userId = req.user.id;

  const farmhouse = await Farmhouse.findById(farmhouseId);
  if (!farmhouse) {
    return res.status(404).json({
      success: false,
      message: "Farmhouse not found",
    });
  }

  const start = moment(checkIn);
  const end = moment(checkOut);

  if (!start.isValid() || !end.isValid() || end.isSameOrBefore(start)) {
    return res.status(400).json({
      success: false,
      message: "Invalid check-in or check-out dates",
    });
  }

  // Check overlapping booking
  const existingBooking = await FarmhouseBooking.findOne({
    farmhouseId,
    status: { $in: ["pending", "confirmed"] },
    $or: [
      {
        checkIn: { $lt: end.toDate() },
        checkOut: { $gt: start.toDate() },
      },
    ],
  });

  if (existingBooking) {
    return res.status(400).json({
      success: false,
      message: "Farmhouse already booked for selected dates",
    });
  }

  const nights = end.diff(start, "days");
  const totalPrice = nights * farmhouse.pricePerNight;

  const booking = await FarmhouseBooking.create({
    userId,
    farmhouseId,
    checkIn: start.toDate(),
    checkOut: end.toDate(),
    totalPrice,
    status: "pending",
  });

  res.json({
    success: true,
    message: "Booking created successfully",
    data: booking,
  });
};


module.exports = {
  createFarmhouseBooking,
};

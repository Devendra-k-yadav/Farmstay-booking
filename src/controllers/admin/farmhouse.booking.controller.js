const { FarmhouseBooking } = require("../../models/farmhouseBooking");
const moment = require("moment-timezone");

const getAllBookings = async (req, res) => {
    console.log("req---", req.user);
    
  const { status, paymentStatus, userId, farmhouseId, fromDate, toDate } = req.query;

  const filters = {
    isDeleted: false,
  };

  if (status) filters.status = status;
  if (paymentStatus) filters.paymentStatus = paymentStatus;
  if (userId) filters.userId = userId;
  if (farmhouseId) filters.farmhouseId = farmhouseId;

  if (fromDate && toDate) {
    const start = moment(fromDate).startOf("day").toDate();
    const end = moment(toDate).endOf("day").toDate();

    filters.$and = [{ checkIn: { $lt: end } }, { checkOut: { $gt: start } }];
  }

  let bookings = await FarmhouseBooking.find(filters)
    .populate({
      path: "userId",
      select: "firstName lastName email phone",
    })
    .populate({
      path: "farmhouseId",
      select: "name location.city location.area pricePerNight ownerId",
    })
    .sort({ createdAt: -1 })
    .lean();

  bookings = bookings.map(({ farmhouseId, userId, ...rest }) => ({
    ...rest,
    guestDetails: userId,
    farmhouseDetails: farmhouseId,
  }));

  res.json({ success: true, data: bookings });
};

module.exports = {
  getAllBookings,
};

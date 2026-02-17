const { Farmhouse } = require("../../models/farmhouse");
const { FarmhouseBooking } = require("../../models/farmhouseBooking");
const moment = require("moment-timezone");


const getHostBookings = async (req, res) => {
  const { id: hostId } = req.user;
  const { status, fromDate, toDate } = req.query;

  const farmhouses = await Farmhouse.find({ ownerId: hostId })
    .select("_id")
    .lean();

  const farmhouseIds = farmhouses.map(f => f._id);

  if (farmhouseIds.length === 0) {
    return res.json({ success: true, data: [] });
  }

  const filters = {
    farmhouseId: { $in: farmhouseIds },
    isDeleted: false,
  };

  if (status) filters.status = status;
  
  if (fromDate && toDate) {
    const start = moment(fromDate).startOf("day").toDate();
    const end = moment(toDate).endOf("day").toDate();

    filters.$and = [
      { checkIn: { $lt: end } },
      { checkOut: { $gt: start } },
    ];
  }

  let bookings = await FarmhouseBooking.find(filters)
    .populate({
      path: "userId",
      select: "firstName lastName email phone",
    })
    .populate({
      path: "farmhouseId",
      select: "name pricePerNight location.city location.area images",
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
  getHostBookings,
};
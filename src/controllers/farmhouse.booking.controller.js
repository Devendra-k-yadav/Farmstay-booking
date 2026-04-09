const { Farmhouse } = require("../models/farmhouse");
const { Listing } = require("../models/listing");
const { FarmhouseBooking } = require("../models/farmhouseBooking");
const BlockedDate = require("../models/blockedDate");
const ListingCalendar = require("../models/listingCalendar");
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

const searchAvailability = async (req, res) => {
  const {
    lat,
    lng,
    radius = 50,
    checkIn,
    checkOut,
    guests = 1,
    minPrice,
    maxPrice,
    amenities,
    propertyType,
    sort = "price_low",
    page = 1,
    limit = 10,
  } = req.query;

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  // ================= MATCH BASE =================
  const matchStage = {
    status: "published",
    isDeleted: false,
    isActive: true,
    "basics.maxGuests": { $gte: Number(guests) },
  };

  if (propertyType) matchStage.propertyType = propertyType;

  if (minPrice || maxPrice) {
    matchStage["pricing.basePrice"] = {};
    if (minPrice) matchStage["pricing.basePrice"].$gte = Number(minPrice);
    if (maxPrice) matchStage["pricing.basePrice"].$lte = Number(maxPrice);
  }

  if (amenities) {
    matchStage.amenities = { $all: amenities.split(",") };
  }

  // ================= PIPELINE =================
  const pipeline = [];

  // ✅ FIX: geoNear FIRST
  if (lat && lng) {
    pipeline.push({
      $geoNear: {
        near: {
          type: "Point",
          coordinates: [parseFloat(lng), parseFloat(lat)],
        },
        distanceField: "distance",
        maxDistance: radius * 1000,
        spherical: true,
        query: matchStage, // ✅ IMPORTANT (replace $match)
      },
    });
  } else {
    pipeline.push({ $match: matchStage });
  }

  // ================= BOOKINGS CHECK =================
  pipeline.push(
    {
      $lookup: {
        from: "farmhousebookings",
        let: { listingId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$farmhouseId", "$$listingId"] },
                  { $in: ["$status", ["pending", "confirmed"]] },
                  { $lt: ["$checkIn", checkOutDate] },
                  { $gt: ["$checkOut", checkInDate] },
                ],
              },
            },
          },
        ],
        as: "bookings",
      },
    },

    // ================= BLOCKED =================
    {
      $lookup: {
        from: "blockeddates",
        let: { listingId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$listingId", "$$listingId"] },
                  { $lte: ["$startDate", checkOutDate] },
                  { $gte: ["$endDate", checkInDate] },
                ],
              },
            },
          },
        ],
        as: "blocked",
      },
    },

    // ================= CALENDAR =================
    {
      $lookup: {
        from: "listingcalendars",
        let: { listingId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$listingId", "$$listingId"] },
                  { $gte: ["$date", checkInDate] },
                  { $lt: ["$date", checkOutDate] },
                  { $eq: ["$isAvailable", false] },
                ],
              },
            },
          },
        ],
        as: "calendarBlocked",
      },
    },

    // ================= FINAL FILTER =================
    {
      $match: {
        bookings: { $size: 0 },
        blocked: { $size: 0 },
        calendarBlocked: { $size: 0 },
      },
    },

    // ================= SORT =================
    {
      $sort:
        sort === "price_high"
          ? { "pricing.basePrice": -1 }
          : sort === "newest"
          ? { createdAt: -1 }
          : { "pricing.basePrice": 1 },
    },

    // ================= PAGINATION =================
    { $skip: (page - 1) * Number(limit) },
    { $limit: Number(limit) },

    // ================= RESPONSE =================
    {
  $project: {
    _id: 1,
    title: "$basics.title",
    price: "$pricing.basePrice",
    currency: "$pricing.currency",
    maxGuests: "$basics.maxGuests",

    "location.village": 1,
    "location.district": 1,
    "location.state": 1,

    amenities: 1,
    image: { $arrayElemAt: ["$images.url", 0] },

    distance: 1,
  }
}
  );

  const results = await Listing.aggregate(pipeline);

  res.json({
    success: true,
    count: results.length,
    data: results,
  });
};

module.exports = {
  createBooking,
  getMyBookings,
  searchAvailability,
};

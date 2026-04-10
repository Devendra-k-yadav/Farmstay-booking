const mongoose = require("mongoose");
const { Listing } = require("../models/listing");
const { FarmhouseBooking } = require("../models/farmhouseBooking");
const BlockedDate = require("../models/blockedDate");
const { getDatesBetween } = require("../utils/dateUtils");
const moment = require("moment-timezone");

const TIME_ZONE = "Asia/Kolkata";

// ================= CREATE BOOKING =================
const createBooking = async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { listingId, checkIn, checkOut, guests, specialRequests } = req.body;

    // ================= VALIDATION =================
    if (!listingId || !checkIn || !checkOut) {
      throw new Error("Missing required fields");
    }

    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      throw new Error("Invalid listingId");
    }

    // ================= DATE NORMALIZATION =================
    const checkInDate = moment.utc(checkIn).startOf("day");
const checkOutDate = moment.utc(checkOut).startOf("day");

    if (!checkInDate.isValid() || !checkOutDate.isValid()) {
      throw new Error("Invalid dates");
    }

    if (!checkOutDate.isAfter(checkInDate)) {
      throw new Error("Check-out must be after check-in");
    }

    const checkInUTC = checkInDate.toDate();
    const checkOutUTC = checkOutDate.toDate();

    // ================= GET LISTING =================
    const listing = await Listing.findById(listingId);

    if (!listing || listing.status !== "published") {
      throw new Error("Listing not available");
    }

    // ================= DATE ARRAY =================
    const datesArray = getDatesBetween(checkInUTC, checkOutUTC);

    if (datesArray.length === 0) {
      throw new Error("Invalid booking duration");
    }

    // ================= ADVANCE BOOKING VALIDATION =================

// Today's date (UTC)
const today = moment.utc().startOf("day");

// Max allowed booking date
const maxAdvanceDate = moment
  .utc()
  .add(listing.advanceBookingDays, "days")
  .endOf("day");

// ❌ Prevent past booking
if (checkInDate.isBefore(today)) {
  throw new Error("Cannot book past dates");
}

// ❌ Prevent too far future booking
if (checkInDate.isAfter(maxAdvanceDate)) {
  throw new Error(
    `You can only book up to ${listing.advanceBookingDays} days in advance`
  );
}
if (checkOutDate.isAfter(maxAdvanceDate)) {
  throw new Error(
    `Checkout cannot exceed ${listing.advanceBookingDays} days from today`
  );
}

    // ================= BLOCKED CHECK =================
    const blocked = await BlockedDate.find({
      listingId,
      date: { $in: datesArray },
    });

    if (blocked.length > 0) {
      throw new Error("Some dates are already booked");
    }

    // ================= PRICE CALCULATION =================
    const nights = datesArray.length;
    const pricePerNight = listing.pricing.basePrice;
    const totalPrice = nights * pricePerNight;

    // ================= CREATE BOOKING =================
    const booking = await FarmhouseBooking.create({
      userId,
      listingId,
      checkIn: checkInUTC,
      checkOut: checkOutUTC,
      nights,
      pricePerNight,
      totalPrice,
      finalAmount: totalPrice,
      paymentStatus: "paid",
      status: "confirmed",
      guests,
      specialRequests,
    });

    // ================= BLOCK DATES =================
    const blockedDates = datesArray.map((date) => ({
      listingId,
      bookingId: booking._id,
      date,
      type: "booking",
      createdBy: userId,
    }));

    try {
  await BlockedDate.insertMany(blockedDates, { ordered: true });
} catch (err) {
  if (err.code === 11000) {
    throw new Error("Some dates were just booked by another user");
  }
  throw err;
}

    return res.status(201).json({
      success: true,
      message: "Booking confirmed successfully",
      data: booking,
    });

  } catch (err) {

    // ================= RACE CONDITION HANDLER =================
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Dates just got booked by someone else",
      });
    }

    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// ================= GET MY BOOKINGS =================
const getMyBookings = async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { status, fromDate, toDate } = req.query;

    const filters = {
      userId,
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

    const bookings = await FarmhouseBooking.find(filters)
      .populate("listingId")
      .sort({ createdAt: -1 })
      .lean();

    const formatted = bookings.map(({ listingId, ...rest }) => ({
      ...rest,
      listingDetails: listingId,
    }));

    return res.json({
      success: true,
      data: formatted,
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ================= SEARCH AVAILABILITY =================
const searchAvailability = async (req, res) => {
  try {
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

    // ================= DATE NORMALIZATION =================
    const checkInDate = moment.utc(checkIn).startOf("day").toDate();
const checkOutDate = moment.utc(checkOut).startOf("day").toDate();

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

    const pipeline = [];

    // ================= GEO SEARCH =================
    if (lat && lng) {
      pipeline.push({
        $geoNear: {
          near: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)], // ✅ correct order
          },
          distanceField: "distance",
          maxDistance: radius * 1000,
          spherical: true,
          query: matchStage,
        },
      });
    } else {
      pipeline.push({ $match: matchStage });
    }

    // ================= BLOCKED DATE FILTER =================
    pipeline.push(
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
                    { $gte: ["$date", checkInDate] },
                    { $lt: ["$date", checkOutDate] },
                  ],
                },
              },
            },
          ],
          as: "blocked",
        },
      },
      {
        $match: {
          blocked: { $size: 0 },
        },
      },
      {
        $sort:
          sort === "price_high"
            ? { "pricing.basePrice": -1 }
            : sort === "newest"
            ? { createdAt: -1 }
            : { "pricing.basePrice": 1 },
      },
      { $skip: (page - 1) * Number(limit) },
      { $limit: Number(limit) }
    );

    const results = await Listing.aggregate(pipeline);

    return res.json({
      success: true,
      count: results.length,
      data: results,
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  searchAvailability,
};
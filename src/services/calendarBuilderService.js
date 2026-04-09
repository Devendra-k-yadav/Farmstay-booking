const ListingCalendar = require("../models/listingCalendar");
const BlockedDate = require("../models/blockedDate");
const { FarmhouseBooking: Booking } = require("../models/farmhouseBooking");
const { Listing } = require("../models/listing");

// ✅ normalize
const normalizeToUTC = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};

// ✅ get all dates in range (IMPORTANT: inclusive)
const getDatesInRange = (start, end) => {
  const dates = [];
  let current = normalizeToUTC(start);
  const last = normalizeToUTC(end);

  while (current <= last) {
    dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
};

// ✅ MAIN BUILDER
const rebuildCalendar = async (listingId) => {
  const listing = await Listing.findById(listingId);
  if (!listing) return;

  const today = normalizeToUTC(new Date());

  // const lastDate = new Date(today);
  // lastDate.setDate(
  //   today.getDate() + (listing.calendarConfig?.advanceBookingDays || 30)
  // );
 const lastCalendarEntry = await ListingCalendar
  .findOne({ listingId })
  .sort({ date: -1 });

if (!lastCalendarEntry) return;

const lastDate = normalizeToUTC(lastCalendarEntry.date);
  // ✅ FETCH BLOCKED RANGES
  const blockedRanges = await BlockedDate.find({
    listingId,
    startDate: { $lte: lastDate },
    endDate: { $gte: today },
  });

  // ✅ FETCH BOOKINGS
  const bookings = await Booking.find({
    farmhouseId: listingId,
    status: { $in: ["confirmed", "pending"] },
    checkIn: { $lte: lastDate },
    checkOut: { $gte: today },
  });

  const bulkOps = [];

  // ========================
  // 1. DEFAULT → AVAILABLE
  // ========================
  const allDates = getDatesInRange(today, lastDate);

  allDates.forEach((date) => {
    bulkOps.push({
      updateOne: {
        filter: { listingId, date },
        update: {
          $set: {
            isAvailable: true,
            source: "default",
          },
        },
        upsert: true,
      },
    });
  });

  // ========================
  // 2. APPLY BLOCKED DATES
  // ========================
  blockedRanges.forEach((range) => {
    const dates = getDatesInRange(range.startDate, range.endDate);

    dates.forEach((date) => {
      bulkOps.push({
        updateOne: {
          filter: { listingId, date },
          update: {
            $set: {
              isAvailable: false,
              source: "manual_block",
            },
          },
          upsert: true,
        },
      });
    });
  });

  // ========================
  // 3. APPLY BOOKINGS (HIGH PRIORITY)
  // ========================
  bookings.forEach((booking) => {
    const dates = getDatesInRange(booking.checkIn, booking.checkOut);

    dates.forEach((date) => {
      bulkOps.push({
        updateOne: {
          filter: { listingId, date },
          update: {
            $set: {
              isAvailable: false,
              source: "booking",
            },
          },
          upsert: true,
        },
      });
    });
  });

  // ✅ EXECUTE
  if (bulkOps.length) {
    await ListingCalendar.bulkWrite(bulkOps);
  }
};

module.exports = { rebuildCalendar };
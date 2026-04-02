const Availability = require("../models/availability");

// ✅ Normalize date (important for consistency)
const normalizeDate = (date) =>
  new Date(new Date(date).toDateString());

// ✅ UPSERT (CORE)
const upsertAvailability = async (listingId, dates) => {
  if (!dates.length) return;

  const bulkOps = dates.map((d) => ({
    updateOne: {
      filter: {
        listingId,
        date: normalizeToUTC(d.date),
      },
      update: {
        $set: {
          isAvailable: d.isAvailable ?? true,
          priceOverride: d.priceOverride,
          source: d.source || "default",
        },
      },
      upsert: true,
    },
  }));

  await Availability.bulkWrite(bulkOps);
};

// ✅ RANGE GENERATOR
const normalizeToUTC = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};

const getDatesInRange = (startDate, endDate) => {
  const dates = [];

  let current = normalizeToUTC(startDate);
  const end = normalizeToUTC(endDate);

  while (current <= end) {
    dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
};

// ✅ GET AVAILABILITY (RAW)
const getAvailability = async (query) => {
  return Availability.find(query).sort({ date: 1 });
};

// ✅ CHECK BOOKING CONFLICT
const checkBookingConflict = async (listingId, dates) => {
  const normalizedDates = dates.map((d) => normalizeDate(d));

  const conflicts = await Availability.find({
    listingId,
    date: { $in: normalizedDates },
    isAvailable: false,
  });

  return conflicts.length > 0;
};

module.exports = {
  upsertAvailability,
  getDatesInRange,
  getAvailability,
  checkBookingConflict,
  normalizeDate,
};
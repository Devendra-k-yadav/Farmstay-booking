const ListingCalendar = require("../models/listingCalendar");

// ✅ Normalize to UTC
const normalizeToUTC = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};

const normalizeDate = (date) => normalizeToUTC(date);

// ✅ NEW: Check past date
const isPastDate = (date) => {
  const today = normalizeToUTC(new Date());
  const d = normalizeToUTC(date);
  return d < today;
};

// ✅ UPSERT (FIXED)
const upsertListingCalendar = async (listingId, dates) => {
  if (!dates.length) return { updated: [], ignored: [] };

  // ❌ Past dates
  const pastDates = dates.filter((d) => isPastDate(d.date));

  // ✅ Valid dates
  const validDates = dates.filter((d) => !isPastDate(d.date));

  if (!validDates.length) {
    return {
      updated: [],
      ignored: pastDates.map((d) => d.date),
    };
  }

  // 🔒 STEP 1: Find booked dates (DO NOT TOUCH)
  const normalizedDates = validDates.map((d) => normalizeToUTC(d.date));

  const bookedDocs = await ListingCalendar.find({
    listingId,
    date: { $in: normalizedDates },
    source: "booking",
  });

  const bookedDatesSet = new Set(
    bookedDocs.map((d) => d.date.getTime())
  );

  // ✅ STEP 2: Filter out booked dates
  const safeDates = validDates.filter(
    (d) => !bookedDatesSet.has(normalizeToUTC(d.date).getTime())
  );

  // ❗ If everything is booked
  if (!safeDates.length) {
    return {
      updated: [],
      ignored: [
        ...pastDates.map((d) => d.date),
        ...bookedDocs.map((d) => d.date),
      ],
    };
  }

  // ✅ STEP 3: Prepare bulk ops
  const bulkOps = safeDates.map((d) => {
    const updateFields = {};

// ✅ Only update price
if (d.priceOverride !== undefined) {
  updateFields.priceOverride = d.priceOverride;
}

// optional metadata
updateFields.source = d.source || "default";

    // 💰 Apply price ONLY if provided
    if (d.priceOverride !== undefined) {
      updateFields.priceOverride = d.priceOverride;
    }

    return {
      updateOne: {
        filter: {
          listingId,
          date: normalizeToUTC(d.date),
          source: { $ne: "booking" }, // 🔥 DOUBLE SAFETY
        },
        update: { $set: updateFields },
        upsert: true,
      },
    };
  });

  // 🚀 Execute bulk write
  await ListingCalendar.bulkWrite(bulkOps);

  // ✅ STEP 4: Prepare response
  return {
    updated: safeDates.map((d) => d.date),
    ignored: [
      ...pastDates.map((d) => d.date),
      ...bookedDocs.map((d) => d.date),
    ],
  };
};

// ✅ RANGE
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

// ✅ GET
const getListingCalendar = async (query) => {
  return ListingCalendar.find(query).sort({ date: 1 });
};

// ✅ BOOKING CONFLICT (OPTIMIZED)
const checkBookingConflict = async (listingId, startDate, endDate) => {
  const dates = getDatesInRange(startDate, endDate);

  const conflict = await ListingCalendar.exists({
    listingId,
    date: { $in: dates },
    isAvailable: false,
  });

  return !!conflict;
};

module.exports = {
  upsertListingCalendar,
  getDatesInRange,
  getListingCalendar,
  checkBookingConflict,
  normalizeDate,
  isPastDate,
};
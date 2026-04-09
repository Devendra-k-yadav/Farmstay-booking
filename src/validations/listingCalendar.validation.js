const BlockedDate = require("../models/blockedDate");

const normalizeToStartOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

// ✅ Check past dates
const validateNoPastDates = (dates) => {
  const today = normalizeToStartOfDay(new Date());

  const pastDates = dates.filter((d) => {
    const input = normalizeToStartOfDay(d.date || d);
    return input < today;
  });

  return pastDates;
};

// ✅ Validate range
const validateDateRange = (startDate, endDate) => {
  const today = normalizeToStartOfDay(new Date());

  if (!startDate || !endDate) {
    return "startDate & endDate required";
  }

  if (new Date(startDate) > new Date(endDate)) {
    return "Invalid date range";
  }

  if (
    normalizeToStartOfDay(startDate) < today ||
    normalizeToStartOfDay(endDate) < today
  ) {
    return "Cannot include past dates";
  }

  return null;
};

// ✅ CHECK BLOCKED DATES
const checkBlockedDates = async (listingId, dates) => {
  const blocked = [];

  for (const d of dates) {
    const exists = await BlockedDate.exists({
      listingId,
      startDate: { $lte: new Date(d.date || d) },
      endDate: { $gte: new Date(d.date || d) },
    });

    if (exists) {
      blocked.push(d.date || d);
    }
  }

  return blocked;
};

module.exports = {
  validateNoPastDates,
  validateDateRange,
  checkBlockedDates,
};
const { Listing } = require("../../models/listing");

const {
  upsertListingCalendar,
  getDatesInRange,
  getListingCalendar,
  normalizeDate,
} = require("../../services/listingCalendarService");

//  Import validations
const {
  validateNoPastDates,
  validateDateRange,
  checkBlockedDates,
} = require("../../validations/listingCalendar.validation");

const BlockedDate = require("../../models/blockedDate");
const { rebuildCalendar } = require("../../services/calendarBuilderService");

// ================= SET =================
const setListingCalendar = async (req, res) => {
  const { id } = req.params;
  const { dates = [] } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  if (listing.status === "pending_review") {
    return res.status(400).json({ success: false, message: "Locked for review" });
  }

  //  VALIDATION (PAST)
  const pastDates = validateNoPastDates(dates);
  if (pastDates.length > 0) {
    return res.status(400).json({
      success: false,
      message:
        "Invalid dates: Past dates cannot be modified. Select present or future dates only.",
      invalidDates: pastDates.map((d) => d.date),
    });
  }

  //  BLOCK VALIDATION
  const blockedDates = await checkBlockedDates(id, dates);
  if (blockedDates.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Some dates are blocked. Please remove block before updating.",
      blockedDates,
    });
  }

  const formatted = dates.map((d) => ({
    date: d.date,
   
    priceOverride: d.priceOverride,
   source: "manual",
  }));

  const result = await upsertListingCalendar(id, formatted);

  res.json({
    success: true,
    message: "Calendar updated",
    data: {
      updatedDates: result.updated,
    },
  });
};

// ================= RANGE =================
const setListingCalendarRange = async (req, res) => {
  const { id } = req.params;
  const { startDate, endDate, priceOverride } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  // ✅ VALIDATION (RANGE)
  const error = validateDateRange(startDate, endDate);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  const rawDates = getDatesInRange(startDate, endDate);

  // ✅ VALIDATION (PAST)
  const pastDates = validateNoPastDates(rawDates);
  if (pastDates.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot modify past dates",
      invalidDates: pastDates,
    });
  }

  // 🔥 STEP 1: FETCH BLOCKED DATES (DO NOT FAIL)
  const blockedDocs = await BlockedDate.find({
    listingId: id,
    date: { $in: rawDates },
  });

  const blockedSet = new Set(
    blockedDocs.map((d) =>
      normalizeDate(d.date).getTime()
    )
  );

  // 🔥 STEP 2: FILTER OUT BLOCKED DATES
  const safeDates = rawDates.filter(
    (d) => !blockedSet.has(normalizeDate(d).getTime())
  );

  // ❗ If all dates are blocked
  if (!safeDates.length) {
    return res.status(400).json({
      success: false,
      message: "All selected dates are blocked",
      blockedDates: blockedDocs.map((d) => d.date),
    });
  }

  // ✅ STEP 3: PREPARE UPSERT DATA (ONLY PRICE)
  const dates = safeDates.map((d) => ({
    date: d,
    priceOverride,
    source: "default",
  }));

  // ✅ STEP 4: UPSERT
  const result = await upsertListingCalendar(id, dates);

  res.json({
    success: true,
    message: "Range updated",
    data: {
      updatedDates: result.updated,
      skippedBlockedDates: blockedDocs.map((d) => d.date), // 👈 helpful for frontend
      range: { startDate, endDate },
    },
  });
};

// ================= BLOCK =================
const blockDates = async (req, res) => {
  const { id } = req.params;
  const { dates = [], note } = req.body;
  const { id: userId } = req.user;

  if (!dates.length) {
    return res.status(400).json({
      success: false,
      message: "Dates array is required",
    });
  }

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) {
    return res.status(404).json({ success: false });
  }

  // ✅ normalize
  const normalizedDates = dates.map(d => normalizeDate(d));

  // ❌ past validation
  const pastDates = validateNoPastDates(normalizedDates);
  if (pastDates.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot block past dates",
      invalidDates: pastDates,
    });
  }

  // ✅ prepare docs
  const docs = normalizedDates.map(date => ({
    listingId: id,
    date,
    note,
    type: "manual",
    createdBy: userId,
  }));

  try {
    await BlockedDate.insertMany(docs, { ordered: false });
  } catch (err) {
    // ignore duplicate errors
  }

  // 🔥 IMPORTANT: update calendar also
  await upsertListingCalendar(
    id,
    normalizedDates.map(date => ({
      date,
    source: "blocked" // ✅ keep only metadata if needed
    }))
  );

  res.json({
    success: true,
    message: "Dates blocked successfully",
    data: { total: docs.length },
  });
};

// ================= UNBLOCK =================
const unblockDates = async (req, res) => {
  const { id } = req.params;
  const { dates = [] } = req.body;
  const { id: userId } = req.user;

  if (!dates.length) {
    return res.status(400).json({
      success: false,
      message: "Dates array is required",
    });
  }

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) {
    return res.status(404).json({ success: false });
  }

  const normalizedDates = dates.map(d => normalizeDate(d));

  // ✅ delete blocked dates
  await BlockedDate.deleteMany({
    listingId: id,
    date: { $in: normalizedDates },
    createdBy: userId,
  });

  // 🔥 IMPORTANT: update calendar also
  await upsertListingCalendar(
    id,
    normalizedDates.map(date => ({
      date,
    source: "default"
    }))
  );

  res.json({
    success: true,
    message: "Dates unblocked successfully",
    data: { total: normalizedDates.length },
  });
};

// ================= CALENDAR =================
const getListingCalendarData = async (req, res) => {
  const { id } = req.params;
  const { startMonth, months = 1 } = req.query;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  const start = new Date(`${startMonth}-01`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + parseInt(months));

  // ✅ 1. get all dates
  const allDates = getDatesInRange(start, end);

  // ✅ 2. get blocked dates
  const blocked = await BlockedDate.find({
    listingId: id,
    date: { $gte: start, $lt: end },
  });

  const blockedSet = new Set(
    blocked.map(b => normalizeDate(b.date).toISOString().split("T")[0])
  );

  // ✅ 3. get calendar (ONLY for priceOverride)
  const calendar = await getListingCalendar({
    listingId: id,
    date: { $gte: start, $lt: end },
  });

  const priceMap = new Map(
    calendar.map(c => [
      normalizeDate(c.date).toISOString().split("T")[0],
      c.priceOverride || null,
    ])
  );

  const grouped = {};

  allDates.forEach((dateObj) => {
    const date = normalizeDate(dateObj);
    const dateStr = date.toISOString().split("T")[0];
    const monthKey = dateStr.slice(0, 7);

    if (!grouped[monthKey]) {
      grouped[monthKey] = {
        month: monthKey,
        days: [],
      };
    }

    const isBlocked = blockedSet.has(dateStr);

    grouped[monthKey].days.push({
      date: dateStr,
      day: date.getDate(),
      isAvailable: !isBlocked, // ✅ computed
      isBlocked,
      price: priceMap.get(dateStr) || null,
    });
  });

  res.json({
    success: true,
    meta: {
      startMonth,
      months: parseInt(months),
    },
    data: grouped,
  });
};

module.exports = {
  setListingCalendar,
  setListingCalendarRange,
  blockDates,
  unblockDates,
  getListingCalendarData,
};
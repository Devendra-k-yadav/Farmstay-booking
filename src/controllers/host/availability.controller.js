const { Listing } = require("../../models/listing");

const {
  upsertAvailability,
  getDatesInRange,
  getAvailability,
  normalizeDate,
} = require("../../services/availabilityService");

// ================= SET =================
const setAvailability = async (req, res) => {
  const { id } = req.params;
  const { dates = [] } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  if (listing.status === "pending_review") {
    return res.status(400).json({ message: "Locked for review" });
  }

  const formatted = dates.map((d) => ({
    date: d.date,
    isAvailable: d.isAvailable ?? true,
    priceOverride: d.priceOverride,
    source: d.isAvailable ? "default" : "manual_block",
  }));

  await upsertAvailability(id, formatted);

  res.json({ success: true, message: "Availability updated" });
};

// ================= RANGE =================
const setAvailabilityRange = async (req, res) => {
  const { id } = req.params;
  const { startDate, endDate, isAvailable = true, priceOverride } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  if (!startDate || !endDate)
    return res.status(400).json({ message: "startDate & endDate required" });

  if (new Date(startDate) > new Date(endDate))
    return res.status(400).json({ message: "Invalid date range" });

  const dates = getDatesInRange(startDate, endDate).map((d) => ({
    date: d,
    isAvailable,
    priceOverride,
    source: isAvailable ? "default" : "manual_block",
  }));

  await upsertAvailability(id, dates);

  res.json({ success: true, message: "Range updated" });
};

// ================= BLOCK =================
const blockDates = async (req, res) => {
  const { id } = req.params;
  const { dates = [] } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  const formatted = dates.map((d) => ({
    date: d,
    isAvailable: false,
    source: "manual_block",
  }));

  await upsertAvailability(id, formatted);

  res.json({ success: true, message: "Dates blocked" });
};

// ================= UNBLOCK =================
const unblockDates = async (req, res) => {
  const { id } = req.params;
  const { dates = [] } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  // ❗ prevent unblocking booked dates
  const existing = await getAvailability({
    listingId: id,
    date: { $in: dates.map((d) => normalizeDate(d)) },
    source: "booking",
  });

  if (existing.length > 0) {
    return res.status(400).json({
      message: "Cannot unblock booked dates",
    });
  }

  const formatted = dates.map((d) => ({
    date: d,
    isAvailable: true,
    source: "default",
  }));

  await upsertAvailability(id, formatted);

  res.json({ success: true, message: "Dates unblocked" });
};

// ================= CALENDAR =================
const getAvailabilityCalendar = async (req, res) => {
  const { id } = req.params;
  const { startMonth, months = 1 } = req.query;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) return res.status(404).json({ success: false });

  const start = new Date(`${startMonth}-01`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + parseInt(months));

  const availability = await getAvailability({
    listingId: id,
    date: { $gte: start, $lt: end },
  });

  const grouped = {};

  availability.forEach((item) => {
    const dateStr = item.date.toISOString().split("T")[0];
    const monthKey = dateStr.slice(0, 7);

    if (!grouped[monthKey]) {
      grouped[monthKey] = {
        month: monthKey,
        days: [],
      };
    }

    grouped[monthKey].days.push({
      date: dateStr,
      day: item.date.getDate(),
      isAvailable: item.isAvailable,
      isBlocked: !item.isAvailable,
      price: item.priceOverride || null,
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
  setAvailability,
  setAvailabilityRange,
  blockDates,
  unblockDates,
  getAvailabilityCalendar,
};
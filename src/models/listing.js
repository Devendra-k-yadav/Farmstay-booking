const mongoose = require("mongoose");

const photoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  thumbnailUrl: { type: String },
  width: Number,
  height: Number,
  isCover: { type: Boolean, default: false },
});

// ✅ COMMON AMENITIES ENUM (SAME AS FARMHOUSE)
const AMENITIES = [
  "wifi",
  "kitchen",
  "air_conditioning",
  "heating",
  "tv",
  "washer",
  "dryer",
  "free_parking",
  "pool",
  "hot_tub",
  "gym",
  "workspace",
  "pet_friendly",
  "smoking_allowed",
];
const listingSchema = new mongoose.Schema(
  {
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    propertyType: {
      type: String,
      enum: ["farmhouse","cottage","villa","treehouse","glamping","cabin","heritage","riverside"],
      required: true,
    },

    basics: {
      title: String,
      description: String,
      bedrooms: Number,
      beds: Number,
      bathrooms: Number,
      maxGuests: Number,
    },

    location: {
  // 📍 Address (rural friendly)
  street: String,
  village: { type: String, required: true },   // ⭐ important for farmhouse
  district: { type: String, required: true },
  state: { type: String, required: true },
  pincode: String,
  country: { type: String, default: "India" },

  // 📌 Map coordinates (IMPORTANT)
  lat: { type: Number },
  lng: { type: Number },

  // 📍 Landmark (useful in villages)
  nearbyLandmark: String,

  // 🌍 GEO JSON (for map search)
  locationPoint: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [lng, lat]
      index: "2dsphere",
    },
  },
},

    photos: [photoSchema],

    pricing: {
      basePrice: Number,
      weekendPrice: Number,
      cleaningFee: Number,
      securityDeposit: Number,
      minNights: Number,
      maxNights: Number,
      instantBook: Boolean,
      currency: { type: String, default: "INR" },
    },

    amenities: {
      type: [String],
      enum: AMENITIES,
      default: [],
    },

    rules: {
      checkInTime: String,
      checkOutTime: String,
      smokingAllowed: Boolean,
      petsAllowed: Boolean,
      partiesAllowed: Boolean,
      childrenAllowed: Boolean,
      additionalRules: String,
      cancellationPolicy: String,
    },

    status: {
      type: String,
      enum: ["draft","pending_review","published","rejected"],
      default: "draft",
    },

    rejectionReason: {
      type: String,
      trim: true,
    },

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

listingSchema.index({ "location.locationPoint": "2dsphere" });
listingSchema.index({ hostId: 1, status: 1 });
listingSchema.index({ "basics.title": "text", "basics.description": "text" });

module.exports.Listing = mongoose.model("Listing", listingSchema);
const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
    trim: true,
    match: /^https?:\/\/[^\s]+$/,
  },
  isPrimary: {
    type: Boolean,
    default: false,
  },
});

const farmhouseSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // STEP 1 FIELDS
    name: {
      type: String,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    location: {
      address: { type: String, trim: true, minlength: 3, maxlength: 200 },
      city: { type: String, trim: true, minlength: 2, maxlength: 100 },
      state: { type: String, trim: true, minlength: 2, maxlength: 100 },
      country: { type: String, trim: true, minlength: 2, maxlength: 100 },
      zipCode: { type: String, trim: true, minlength: 3, maxlength: 15 },
      coordinates: {
        lat: { type: Number, min: -90, max: 90 },
        lng: { type: Number, min: -180, max: 180 },
      },
    },
    capacity: { type: Number, min: 1, max: 30 },
    bedrooms: { type: Number, min: 0, max: 20 },
    beds: { type: Number, min: 0, max: 50 },
    bathrooms: { type: Number, min: 0, max: 20 },
    pricePerNight: { type: Number, min: 0 },

    // STEP 2 FIELDS
    amenities: [
      {
        type: String,
        enum: [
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
        ],
      },
    ],
    images: {
      type: [imageSchema],
      default: [],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ["draft", "pending", "active", "inactive", "rejected"],
      default: "draft",
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexes for faster searching
farmhouseSchema.index({ "location.city": 1, pricePerNight: 1 });
farmhouseSchema.index({ name: "text", description: "text" });

module.exports.Farmhouse = mongoose.model("Farmhouse", farmhouseSchema);

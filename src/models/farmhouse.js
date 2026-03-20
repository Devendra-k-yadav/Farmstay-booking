const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
    trim: true,
    match: [/^(https?:\/\/)[^\s$.?#].[^\s]*$/, "Invalid image URL format"],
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
      area: { type: String, trim: true, minlength: 2, maxlength: 100 },
      city: { type: String, trim: true, minlength: 2, maxlength: 100 },
      state: { type: String, trim: true, minlength: 2, maxlength: 100 },
      country: { type: String, trim: true, minlength: 2, maxlength: 100 },
      zipCode: { type: String, trim: true, minlength: 3, maxlength: 15 },

      // GEOJSON LOCATION
      locationPoint: {
        type: {
          type: String,
          enum: ["Point"],
          default: "Point",
        },
        coordinates: {
          type: [Number], // [lng, lat]
          default: [78.9629, 20.5937], // India center
        },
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
      enum: ["draft", "pending","pending_review", "active", "inactive", "rejected"],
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
  { timestamps: true },
);

// Indexes
farmhouseSchema.index({ ownerId: 1 });
farmhouseSchema.index({ "location.city": 1, "location.area": 1, pricePerNight: 1 });
farmhouseSchema.index({ name: "text", description: "text" });
farmhouseSchema.index({ "location.locationPoint": "2dsphere" });

module.exports.Farmhouse = mongoose.model("Farmhouse", farmhouseSchema);

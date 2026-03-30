const mongoose = require("mongoose");

const photoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  thumbnailUrl: { type: String },
  width: Number,
  height: Number,
  isCover: { type: Boolean, default: false },
});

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

    // ✅ REMOVE required (STEP 1 handles this)
    propertyType: {
      type: String,
      enum: ["farmhouse","cottage","villa","treehouse","glamping","cabin","heritage","riverside"],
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
      street: String,

     
      village: { type: String },
      district: { type: String },
      state: { type: String },

      pincode: String,
      country: { type: String, default: "India" },
      nearbyLandmark: String,

      locationPoint: {
        type: {
          type: String,
          enum: ["Point"],
        
        },
        coordinates: {
          type: [Number],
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

    onboardingProgress: {
  currentStep: {
    type: String,
    default: "basics",
  },
  completedSteps: {
    type: [String],
    default: [],
  },
  lastUpdatedStep: {
    type: String,
  },
},

    lastDraftSavedAt: Date,
    submittedAt: Date,

    availability: [
      {
        date: { type: Date, required: true },
        isAvailable: { type: Boolean, default: true },
        priceOverride: Number,
      },
    ],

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

// INDEXES
listingSchema.index({ "location.locationPoint": "2dsphere" });
listingSchema.index({ hostId: 1, status: 1 });
listingSchema.index({ "basics.title": "text", "basics.description": "text" });

listingSchema.methods.isReadyForReview = function () {
  return (
    this.propertyType &&
    this.basics?.title &&
    this.basics?.description &&
    this.location?.district &&
    this.photos?.length > 0 &&
    this.pricing?.basePrice &&
    this.amenities?.length > 0 &&
    this.rules
  );
};

module.exports.Listing = mongoose.model("Listing", listingSchema);
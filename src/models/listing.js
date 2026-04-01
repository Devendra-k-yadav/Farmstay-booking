const mongoose = require("mongoose");

// ================= IMAGE SCHEMA =================
const imageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  category: { type: String, required: true }, // bedroom, kitchen
  label: { type: String, required: true },    // master bedroom
  order: { type: Number, default: 0 },
  isCover: { type: Boolean, default: false },
});

// ================= AMENITIES =================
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

// ================= CANCELLATION POLICIES =================
const CANCELLATION_POLICIES = [
  "flexible",   // full refund 24h before
  "moderate",   // 5 days before
  "strict",     // limited refund
  "non_refundable",
];

// ================= MAIN SCHEMA =================
const listingSchema = new mongoose.Schema(
  {
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    propertyType: {
      type: String,
      enum: [
        "farmhouse",
        "cottage",
        "villa",
        "treehouse",
        "glamping",
        "cabin",
        "heritage",
        "riverside",
      ],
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
      village: String,
      district: String,
      state: String,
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

    // ✅ NEW AIRBNB IMAGE SYSTEM
    images: {
      type: [imageSchema],
      default: [],
    },

    // ✅ PHOTO TOUR SECTIONS
    photoTour: {
      type: [
        {
          category: String,
          label: String,
        },
      ],
      default: [],
    },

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
      lastUpdatedStep: String,
    },

    lastDraftSavedAt: Date,
    submittedAt: Date,

    availability: {
      type: [
        {
          date: { type: Date, required: true },
          isAvailable: { type: Boolean, default: true },
          priceOverride: Number,
        },
      ],
      default: [],
    },

    // ✅ FIXED RULES
    rules: {
      checkInTime: String,
      checkOutTime: String,
      smokingAllowed: Boolean,
      petsAllowed: Boolean,
      partiesAllowed: Boolean,
      childrenAllowed: Boolean,
      additionalRules: String,

      cancellationPolicy: {
        type: String,
        enum: CANCELLATION_POLICIES,
        default: "moderate",
      },
    },

    status: {
      type: String,
      enum: ["draft", "pending_review", "published", "rejected"],
      default: "draft",
    },

    rejectionReason: {
      type: String,
      trim: true,
    },

    isDeleted: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ================= INDEXES =================
listingSchema.index({ "location.locationPoint": "2dsphere" });
listingSchema.index({ hostId: 1, status: 1 });
listingSchema.index({ "basics.title": "text", "basics.description": "text" });

// ================= METHODS =================

// ✅ STEP TRACKING
listingSchema.methods.completeStep = function (stepName) {
  if (!this.onboardingProgress.completedSteps.includes(stepName)) {
    this.onboardingProgress.completedSteps.push(stepName);
  }

  this.onboardingProgress.lastUpdatedStep = stepName;

  const STEP_ORDER = [
    "basics",
    "location",
    "photo_tour",
    "pricing",
    "availability",
    "amenities",
    "rules",
    "review",
  ];

  const currentIndex = STEP_ORDER.indexOf(stepName);
  const nextStep = STEP_ORDER[currentIndex + 1] || "review";

  this.onboardingProgress.currentStep = nextStep;
};

// ✅ READY CHECK (UPDATED)
listingSchema.methods.isReadyForReview = function () {
  return (
    this.propertyType &&
    this.basics?.title &&
    this.basics?.description &&
    this.location?.district &&
    this.photoTour?.length > 0 &&
    this.images?.length > 0 &&
    this.pricing?.basePrice &&
    this.amenities?.length > 0 &&
    this.rules &&
    this.availability?.length > 0
  );
};

module.exports.Listing = mongoose.model("Listing", listingSchema);
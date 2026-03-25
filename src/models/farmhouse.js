const mongoose = require("mongoose");

// ==================== SUB-SCHEMAS ====================

const imageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
    trim: true,
    match: [/^(https?:\/\/)[^\s$.?#].[^\s]*$/, "Invalid image URL format"],
  },
  caption: {
    type: String,
    trim: true,
    maxlength: 100,
  },
  isPrimary: {
    type: Boolean,
    default: false,
  },
  displayOrder: {
    type: Number,
    default: 0,
  },
});

// ==================== ENUMS ====================

const PROPERTY_TYPES = [
  "farmhouse",
  "cottage",
  "villa",
  "treehouse",
  "glamping",
  "cabin",
  "heritage",
  "riverside",
];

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
  "fireplace",
  "bbq_grill",
  "outdoor_seating",
  "garden",
  "balcony",
  "security_cameras",
  "first_aid_kit",
  "fire_extinguisher",
];

const ONBOARDING_STEPS = [
  "property_details",
  "location",
  "amenities",
  "images",
  "pricing",
  "rules",
  "review",
];

const STATUS = {
  DRAFT: "draft",
  PENDING_REVIEW: "pending_review",
  PUBLISHED: "published",
  REJECTED: "rejected",
  UNLISTED: "unlisted",
};

const CANCELLATION_POLICIES = [
  "flexible",
  "moderate",
  "strict",
  "super_strict",
];

// ==================== MAIN SCHEMA ====================

const farmhouseSchema = new mongoose.Schema(
  {
    // ==================== OWNER ====================
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ==================== STEP 1 ====================
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      required: true,
    },

    basics: {
      title: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 100,
      },
      description: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 2000,
      },
      bedrooms: { type: Number, required: true, min: 0, max: 50 },
      beds: { type: Number, required: true, min: 1, max: 100 },
      bathrooms: { type: Number, required: true, min: 1, max: 20 },
      maxGuests: { type: Number, required: true, min: 1, max: 100 },
      propertySize: {
        value: { type: Number, min: 100, max: 1000000 },
        unit: { type: String, enum: ["sqft", "sqm", "acres"], default: "sqft" },
      },
    },

    // ==================== STEP 2 (OPTIONAL) ====================
    location: {
      street: String,
      village: { type: String }, // ❌ removed required
      district: { type: String },
      state: { type: String },
      pincode: { type: String, match: /^[0-9]{6}$/ },
      country: { type: String, default: "India" },
      nearbyLandmark: String,

      locationPoint: {
        type: {
          type: String,
          enum: ["Point"],
          default: "Point",
        },
        coordinates: {
          type: [Number],
          default: [0, 0], // ✅ FIX
        },
      },
    },

    // ==================== STEP 3 ====================
    amenities: {
      type: [String],
      enum: AMENITIES,
      default: [],
    },

    // ==================== STEP 4 ====================
    images: {
      type: [imageSchema],
      default: [],
    },

    // ==================== STEP 5 (OPTIONAL) ====================
    pricing: {
      basePrice: { type: Number }, // ❌ removed required
      weekendPrice: Number,
      cleaningFee: { type: Number, default: 0 },
      securityDeposit: { type: Number, default: 0 },
      minNights: { type: Number, default: 1 },
      maxNights: { type: Number, default: 30 },
      extraGuestFee: { type: Number, default: 0 },
      instantBook: { type: Boolean, default: false },
      currency: { type: String, default: "INR" },
    },

    // ==================== STEP 6 (OPTIONAL) ====================
    rules: {
      checkInTime: { type: String }, // ❌ removed required
      checkOutTime: { type: String },
      smokingAllowed: { type: Boolean, default: false },
      petsAllowed: { type: Boolean, default: false },
      partiesAllowed: { type: Boolean, default: false },
      childrenAllowed: { type: Boolean, default: true },
      additionalRules: String,
      cancellationPolicy: {
        type: String,
        enum: CANCELLATION_POLICIES,
        default: "flexible",
      },
    },

    // ==================== ONBOARDING ====================
    onboardingProgress: {
      currentStep: {
        type: String,
        enum: ONBOARDING_STEPS,
        default: "property_details",
      },
      completedSteps: {
        type: [String],
        enum: ONBOARDING_STEPS,
        default: [],
      },
      lastUpdatedStep: {
        type: String,
        enum: ONBOARDING_STEPS,
      },
    },

    // ==================== STATUS ====================
    status: {
      type: String,
      enum: Object.values(STATUS),
      default: STATUS.DRAFT,
    },

    isDeleted: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ==================== INDEXES ====================

// Geo index
farmhouseSchema.index({ "location.locationPoint": "2dsphere" });

// Owner queries
farmhouseSchema.index({ ownerId: 1, status: 1 });

// Status filtering
farmhouseSchema.index({ status: 1 });

// Active + deleted
farmhouseSchema.index({ isDeleted: 1, isActive: 1 });

// Price filtering
farmhouseSchema.index({ "pricing.basePrice": 1 });

// Sorting
farmhouseSchema.index({ createdAt: -1 });

// Common search optimization
farmhouseSchema.index({
  status: 1,
  isDeleted: 1,
  isActive: 1,
});

// ==================== METHODS ====================

farmhouseSchema.methods.completeStep = function (step) {
  if (
    ONBOARDING_STEPS.includes(step) &&
    !this.onboardingProgress.completedSteps.includes(step)
  ) {
    this.onboardingProgress.completedSteps.push(step);
    this.onboardingProgress.lastUpdatedStep = step;

    const index = ONBOARDING_STEPS.indexOf(step);
    if (index < ONBOARDING_STEPS.length - 1) {
      this.onboardingProgress.currentStep = ONBOARDING_STEPS[index + 1];
    }
  }
  return this;
};

farmhouseSchema.methods.isReadyForReview = function () {
  return ONBOARDING_STEPS.filter((s) => s !== "review").every((s) =>
    this.onboardingProgress.completedSteps.includes(s),
  );
};

// ==================== EXPORT ====================

module.exports = { Farmhouse: mongoose.model("Farmhouse", farmhouseSchema) };

const Joi = require("joi");

const validateFarmhouseImageId = (data = {}) => {
  const schema = Joi.object({
    imageId: Joi.objectId().required().messages({
      "any.required": "imageId is required",
      "string.pattern.name": "Invalid imageId",
    }),
  });

  return schema.validate(data);
};

const validateFarmhouseStatusUpdate = (data) => {
  const schema = Joi.object({
    status: Joi.string().valid("published", "rejected", "unlisted").required(),
    rejectionReason: Joi.string().trim().allow(null, "").when("status", {
      is: "rejected",
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
  });

  return schema.validate(data);
};

const validateFarmhouseId = (data) => {
  const schema = Joi.object({
    farmhouseId: Joi.objectId().required().messages({
      "any.required": "Farmhouse ID is required",
      "string.pattern.base": "Invalid Farmhouse ID",
    }),
  });

  return schema.validate(data);
};

const timeValidator = Joi.string()
  .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
  .message("Time must be in HH:MM format (24-hour)");

const coordinatesValidator = Joi.array()
  .items(Joi.number())
  .length(2);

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

const CANCELLATION_POLICIES = [
  "flexible",
  "moderate",
  "strict",
  "super_strict",
];

// ==================== SUB SCHEMAS ====================

const basicsSchema = Joi.object({
  title: Joi.string().min(10).max(100).required(),
  description: Joi.string().min(10).max(2000).required(),
  bedrooms: Joi.number().integer().min(0).max(50).required(),
  beds: Joi.number().integer().min(1).max(100).required(),
  bathrooms: Joi.number().integer().min(1).max(20).required(),
  maxGuests: Joi.number().integer().min(1).max(100).required(),
  propertySize: Joi.object({
    value: Joi.number().min(100).max(1000000),
    unit: Joi.string().valid("sqft", "sqm", "acres").default("sqft"),
  }).optional(),
});

const locationSchema = Joi.object({
  street: Joi.string().max(200).allow(""),
  village: Joi.string().min(2).max(100).required(),
  district: Joi.string().min(2).max(100).required(),
  state: Joi.string().min(2).max(100).required(),
  pincode: Joi.string().length(6).pattern(/^[0-9]{6}$/),
  country: Joi.string().default("India"),
  nearbyLandmark: Joi.string().max(200).allow(""),
  locationPoint: Joi.object({
    type: Joi.string().valid("Point").default("Point"),
    coordinates: coordinatesValidator.required(),
  }).required(),
});

// ==================== STEP VALIDATIONS ====================

const stepPropertyDetailsSchema = Joi.object({
  propertyType: Joi.string().valid(...PROPERTY_TYPES).required(),
  basics: basicsSchema.required(),
});

const stepLocationSchema = Joi.object({
  location: locationSchema.required(),
});

const stepAmenitiesSchema = Joi.object({
  amenities: Joi.array()
    .items(Joi.string().valid(...AMENITIES))
    .max(30)
    .unique()
    .default([]),
});

const stepPricingSchema = Joi.object({
  pricing: Joi.object({
    basePrice: Joi.number().min(500).max(500000).required(),
    weekendPrice: Joi.number().min(500).max(500000).allow(null),
    cleaningFee: Joi.number().min(0).max(50000).default(0),
    securityDeposit: Joi.number().min(0).max(100000).default(0),
    minNights: Joi.number().min(1).max(365).required(),
    maxNights: Joi.number().min(1).max(365).default(30),
    extraGuestFee: Joi.number().min(0).max(10000).default(0),
    instantBook: Joi.boolean().default(false),
    currency: Joi.string().valid("INR", "USD", "EUR").default("INR"),
  }).required(),
});

const stepRulesSchema = Joi.object({
  rules: Joi.object({
    checkInTime: timeValidator.required(),
    checkOutTime: timeValidator.required(),
    cancellationPolicy: Joi.string().valid(...CANCELLATION_POLICIES).required(),
  }).required(),
});

const updateFarmhouseSchema = Joi.object({
  propertyType: Joi.string().valid(...PROPERTY_TYPES),
  basics: basicsSchema,
  location: locationSchema,
  amenities: Joi.array().items(Joi.string().valid(...AMENITIES)),
  pricing: stepPricingSchema.extract("pricing").optional(),
  rules: stepRulesSchema.extract("rules").optional(),
}).min(1);

module.exports = {
  stepPropertyDetailsSchema,
  stepLocationSchema,
  stepAmenitiesSchema,
  stepPricingSchema,
  stepRulesSchema,
  updateFarmhouseSchema,
  validateFarmhouseId,
  validateFarmhouseImageId,
  validateFarmhouseStatusUpdate,
};
const Joi = require("joi");

// ✅ COMMON AMENITIES
const allowedAmenities = [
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

// ================= LOCATION =================
const locationSchema = Joi.object({
  street: Joi.string().trim().min(3).max(200).optional(),
  village: Joi.string().trim().min(2).max(100).optional(),
  district: Joi.string().trim().min(2).max(100).optional(),
  state: Joi.string().trim().min(2).max(100).optional(),
  pincode: Joi.string().trim().min(3).max(10).optional(),
  country: Joi.string().trim().optional(),
  nearbyLandmark: Joi.string().trim().max(200).optional(),
  lat: Joi.number().min(-90).max(90),
  lng: Joi.number().min(-180).max(180),
}).and("lat", "lng");

// ================= STEP 1 =================
const validateListingStep1 = (data) => {
  const schema = Joi.object({
    propertyType: Joi.string().required(),

    basics: Joi.object({
      title: Joi.string().max(80).required(),
      description: Joi.string().max(1000).required(),
      bedrooms: Joi.number().min(1).required(),
      beds: Joi.number().min(1).required(),
      bathrooms: Joi.number().min(1).required(),
      maxGuests: Joi.number().min(1).required(),
    }).required(),
  });

  return schema.validate(data);
};

// ================= STEP 3 (LOCATION) =================
const validateListingLocation = (data) => {
  const schema = Joi.object({
    location: locationSchema.required(),
  });

  return schema.validate(data);
};

// ================= STEP 5 (PRICING) =================
const validateListingPricing = (data) => {
  const schema = Joi.object({
    pricing: Joi.object({
      basePrice: Joi.number().min(0).required(),
      weekendPrice: Joi.number().optional(),
      cleaningFee: Joi.number().optional(),
      securityDeposit: Joi.number().optional(),
      minNights: Joi.number().optional(),
      maxNights: Joi.number().optional(),
      instantBook: Joi.boolean().optional(),
    }).required(),
  });

  return schema.validate(data);
};

// ================= STEP 7 (AMENITIES) =================
const validateListingAmenities = (data) => {
  if (data.amenities && !Array.isArray(data.amenities)) {
    data.amenities = [data.amenities]; // form-data fix
  }

  const schema = Joi.object({
    amenities: Joi.array()
      .items(Joi.string().valid(...allowedAmenities))
      .required(),
  });

  return schema.validate(data);
};

// ================= STEP 8 (RULES) =================
const validateListingRules = (data) => {
  const schema = Joi.object({
    rules: Joi.object({
      checkInTime: Joi.string().required(),
      checkOutTime: Joi.string().required(),
      smokingAllowed: Joi.boolean(),
      petsAllowed: Joi.boolean(),
      partiesAllowed: Joi.boolean(),
      childrenAllowed: Joi.boolean(),
      cancellationPolicy: Joi.string(),
    }).required(),
  });

  return schema.validate(data);
};

// ================= STATUS UPDATE =================
const validateListingStatusUpdate = (data) => {
  const schema = Joi.object({
    status: Joi.string().valid("approved", "rejected").required(),

    rejectionReason: Joi.string().trim().allow("").when("status", {
      is: "rejected",
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
  });

  return schema.validate(data);
};

module.exports = {
  validateListingStep1,
  validateListingLocation,
  validateListingPricing,
  validateListingAmenities,
  validateListingRules,
  validateListingStatusUpdate,
};
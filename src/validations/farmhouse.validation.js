const Joi = require("joi");

// Capacity details schema (shared)
const capacityDetailsSchema = Joi.object({
  adults: Joi.number().integer().min(1).max(20).required(),
  children: Joi.number().integer().min(0).max(15).required(),
  infants: Joi.number().integer().min(0).max(10).required(),
  pets: Joi.number().integer().min(0).max(5).required(),
});

// Location schema for create (lat/lng required)
const locationSchema = Joi.object({
  address: Joi.string().trim().required(),
  city: Joi.string().trim().required(),
  state: Joi.string().trim().required(),
  country: Joi.string().trim().required(),
  zipCode: Joi.string().optional(),
  coordinates: Joi.object({
    lat: Joi.number().required(),
    lng: Joi.number().required(),
  }).required(),
});

// Location schema for update (lat/lng optional)
const updateLocationSchema = Joi.object({
  address: Joi.string().trim().optional(),
  city: Joi.string().trim().optional(),
  state: Joi.string().trim().optional(),
  country: Joi.string().trim().optional(),
  zipCode: Joi.string().optional(),
  coordinates: Joi.object({
    lat: Joi.number().optional(),
    lng: Joi.number().optional(),
  }).optional(),
});

// Common amenities
const amenitiesList = [
  "pool",
  "wifi",
  "parking",
  "kitchen",
  "air_conditioning",
  "tv",
  "garden",
  "bbq",
  "pets_allowed",
  "indoor_games",
];

// Create farmhouse validation
const validateFarmhouse = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(2000).optional(),
    location: locationSchema.required(),
    pricePerNight: Joi.number().min(0).required(),
    capacityDetails: capacityDetailsSchema.required(),
    amenities: Joi.array()
      .items(Joi.string().valid(...amenitiesList))
      .optional(),
    status: Joi.string()
      .valid("pending", "active", "inactive", "rejected")
      .optional(),
    isDeleted: Joi.boolean().optional(),
  });

  return schema.validate(data);
};

// Update farmhouse validation
const validateUpdateFarmhouse = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(2000).optional(),
    location: updateLocationSchema.optional(),
    pricePerNight: Joi.number().min(0).optional(),
    capacityDetails: capacityDetailsSchema.optional(),
    amenities: Joi.array()
      .items(Joi.string().valid(...amenitiesList))
      .optional(),
    status: Joi.string()
      .valid("pending", "active", "inactive", "rejected")
      .optional(),
    isDeleted: Joi.boolean().optional(),
  });

  return schema.validate(data);
};

const validateFarmhouseImageId = (data) => {
  const schema = Joi.object({
    imageId: Joi.objectId().required().messages({
      "any.required": "imageId is required",
      "string.pattern.name": "Invalid imageId",
    }),
  });

  return schema.validate(data);
};

module.exports = {
  validateFarmhouse,
  validateUpdateFarmhouse,
  validateFarmhouseImageId,
  validateFarmhouseImageId,
};

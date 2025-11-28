const Joi = require("joi");

const locationSchema = Joi.object({
  address: Joi.string().trim().min(3).max(200).optional(),
  city: Joi.string().trim().min(2).max(100).optional(),
  state: Joi.string().trim().min(2).max(100).optional(),
  country: Joi.string().trim().min(2).max(100).optional(),
  zipCode: Joi.string().trim().min(3).max(15).optional(),

  coordinates: Joi.object({
    lat: Joi.number().min(-90).max(90).optional(),
    lng: Joi.number().min(-180).max(180).optional(),
  }).optional(),
});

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

const amenitiesSchema = Joi.array().items(Joi.string().valid(...allowedAmenities)).optional();

const validateFarmhouseStep = (data) => {
  if (data.amenities && !Array.isArray(data.amenities)) {
    data.amenities = [data.amenities];
  }

  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(2000).optional(),
    location: locationSchema.optional(),
    pricePerNight: Joi.number().min(0).optional(),
    capacity: Joi.number().min(1).max(30).optional(),
    bedrooms: Joi.number().min(0).max(20).optional(),
    beds: Joi.number().min(0).max(50).optional(),
    bathrooms: Joi.number().min(0).max(20).optional(),
    amenities: amenitiesSchema,
  }).min(1);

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
  validateFarmhouseStep,
  validateFarmhouseImageId,
};

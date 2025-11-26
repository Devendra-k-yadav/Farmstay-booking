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

const amenitiesSchema = Joi.array().items(
  Joi.string().valid(...allowedAmenities)
);

const validateFarmhouseStep = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(2000).optional(),
    location: locationSchema.optional(),
    pricePerNight: Joi.number().min(0).optional(),
    capacity: Joi.number().min(1).max(30).optional(),
    bedrooms: Joi.number().min(0).max(20).optional(),
    beds: Joi.number().min(0).max(50).optional(),
    bathrooms: Joi.number().min(0).max(20).optional(),
    amenities: amenitiesSchema.optional(),
  }).min(1);

  return schema.validate(data);
};

const validateFarmhouseFinal = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(2000).required(),

    location: locationSchema.fork(
      ["address", "city", "state", "country"],
      (field) => field.required()
    ),

    pricePerNight: Joi.number().min(0).required(),
    capacity: Joi.number().min(1).max(30).required(),

    bedrooms: Joi.number().min(0).max(20).required(),
    beds: Joi.number().min(0).max(50).required(),
    bathrooms: Joi.number().min(0).max(20).required(),

    amenities: amenitiesSchema.min(1).required(),
  });

  return schema.validate(data);
};

module.exports = {
  validateFarmhouseStep,
  validateFarmhouseFinal,
};

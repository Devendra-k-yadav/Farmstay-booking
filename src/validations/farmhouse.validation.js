const Joi = require("joi");

const locationSchema = Joi.object({
  address: Joi.string().trim().min(3).max(200).optional(),
  area: Joi.string().trim().min(2).max(100).optional(),
  city: Joi.string().trim().min(2).max(100).optional(),
  state: Joi.string().trim().min(2).max(100).optional(),
  country: Joi.string().trim().min(2).max(100).optional(),
  zipCode: Joi.string().trim().min(3).max(15).optional(),

  coordinates: Joi.object({
    lat: Joi.number().min(-90).max(90),
    lng: Joi.number().min(-180).max(180),
  })
    .and("lat", "lng")
    .optional(),
});

const validateFarmhouseStep1 = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    location: locationSchema.required(),
    pricePerNight: Joi.number().min(0).required(),
    capacity: Joi.number().min(1).max(30).required(),
    bedrooms: Joi.number().min(0).max(20).required(),
    beds: Joi.number().min(0).max(50).required(),
    bathrooms: Joi.number().min(0).max(20).required(),
  });

  return schema.validate(data);
};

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

const amenitiesSchema = Joi.array()
  .items(Joi.string().valid(...allowedAmenities))
  .required();

const validateFarmhouseStep2 = (data) => {
  if (data.amenities && !Array.isArray(data.amenities)) {
    data.amenities = [data.amenities]; // For form-data case
  }

  const schema = Joi.object({
    amenities: amenitiesSchema,
    description: Joi.string().trim().max(2000).required(),
    images: Joi.array().optional(),
  });

  return schema.validate(data);
};

const validateFarmhouseCreate = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    location: locationSchema.required(),
    pricePerNight: Joi.number().min(0).required(),
    capacity: Joi.number().min(1).max(30).required(),
    bedrooms: Joi.number().min(0).max(20).required(),
    beds: Joi.number().min(0).max(50).required(),
    bathrooms: Joi.number().min(0).max(20).required(),
    amenities: Joi.array()
      .items(Joi.string().valid(...allowedAmenities))
      .required(),
    description: Joi.string().trim().max(2000).required(),
  });

  return schema.validate(data);
};

const validateFarmhouseUpdate = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).optional(),
    location: locationSchema.optional(),
    pricePerNight: Joi.number().min(0).optional(),
    capacity: Joi.number().min(1).max(30).optional(),
    bedrooms: Joi.number().min(0).max(20).optional(),
    beds: Joi.number().min(0).max(50).optional(),
    bathrooms: Joi.number().min(0).max(20).optional(),

    amenities: Joi.array()
      .items(Joi.string().valid(...allowedAmenities))
      .optional(),
    description: Joi.string().trim().max(2000).optional(),
    images: Joi.array().items(Joi.string()).optional(),
  }).min(1); // Must update at least one field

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

const validateFarmhouseStatusUpdate = (data) => {
  const schema = Joi.object({
    status: Joi.string().valid("pending", "approved", "rejected").required(),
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


module.exports = {
  validateFarmhouseId,
  validateFarmhouseStep1,
  validateFarmhouseStep2,
  validateFarmhouseCreate,
  validateFarmhouseUpdate,
  validateFarmhouseImageId,
  validateFarmhouseStatusUpdate,
};

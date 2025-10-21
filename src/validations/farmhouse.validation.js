const Joi = require("joi");

const capacityDetailsSchema = Joi.object({
  adults: Joi.number().integer().min(1).max(20).required(),
  children: Joi.number().integer().min(0).max(15).required(),
  infants: Joi.number().integer().min(0).max(10).required(),
  pets: Joi.number().integer().min(0).max(5).required(),
});

const validateFarmhouse = (data) => {
  const schema = Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(2000).optional(),
    location: Joi.object({
      address: Joi.string().trim().required(),
      city: Joi.string().trim().required(),
      state: Joi.string().trim().required(),
      country: Joi.string().trim().required(),
      zipCode: Joi.string().optional(),
      coordinates: Joi.object({
        lat: Joi.number().required(),
        lng: Joi.number().required(),
      }).required(),
    }).required(),
    pricePerNight: Joi.number().min(0).required(),
    capacityDetails: capacityDetailsSchema.required(),
    amenities: Joi.array()
      .items(
        Joi.string().valid(
          "pool",
          "wifi",
          "parking",
          "kitchen",
          "air_conditioning",
          "tv",
          "garden",
          "bbq",
          "pets_allowed",
          "indoor_games"
        )
      )
      .optional(),
    status: Joi.string()
      .valid("pending", "active", "inactive", "rejected")
      .optional(),
    isDeleted: Joi.boolean().optional(),
  });

  return schema.validate(data);
};

module.exports = { validateFarmhouse };

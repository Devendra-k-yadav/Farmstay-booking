const Joi = require("joi");

const validateAddReview = (data) => {
  const schema = Joi.object({
    farmhouseId: Joi.objectId().required().messages({
      "any.required": "Farmhouse ID is required",
      "string.pattern.base": "Invalid Farmhouse ID",
    }),

    categories: Joi.object({
      cleanliness: Joi.number().integer().min(1).max(5).required(),
      accuracy: Joi.number().integer().min(1).max(5).required(),
      checkIn: Joi.number().integer().min(1).max(5).required(),
      communication: Joi.number().integer().min(1).max(5).required(),
      location: Joi.number().integer().min(1).max(5).required(),
      value: Joi.number().integer().min(1).max(5).required(),
    })
      .required()
      .messages({
        "any.required": "Rating categories are required",
      }),

    review: Joi.string().trim().max(1000).allow("").optional(),
  });

  return schema.validate(data);
};

module.exports = { validateAddReview };

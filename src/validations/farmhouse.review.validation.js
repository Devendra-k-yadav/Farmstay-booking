const Joi = require("joi");

const validateAddReview = (data) => {
  const schema = Joi.object({
    farmhouseId: Joi.objectId().required().messages({
      "any.required": "Farmhouse ID is required",
      "string.pattern.base": "Invalid Farmhouse ID",
    }),

    categories: Joi.object({
      cleanliness: Joi.number().integer().min(1).max(5),
      accuracy: Joi.number().integer().min(1).max(5),
      checkIn: Joi.number().integer().min(1).max(5),
      communication: Joi.number().integer().min(1).max(5),
      location: Joi.number().integer().min(1).max(5),
      value: Joi.number().integer().min(1).max(5),
    })
      .min(1) // ⭐ atleast one field required
      .required()
      .messages({
        "object.min": "At least one rating category is required",
        "any.required": "Rating categories are required",
      }),

    review: Joi.string().trim().max(1000).allow("").optional(),
  });

  return schema.validate(data);
};

module.exports = { validateAddReview };
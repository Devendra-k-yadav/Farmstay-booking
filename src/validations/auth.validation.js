const Joi = require("joi");

const validateAuth = (data) => {
  const schema = Joi.object({
    phone: Joi.string().pattern(/^[0-9]{10}$/).optional(),
    email: Joi.string().email().min(6).max(254).optional(),
    otp: Joi.string().length(6).required(),
  })
    .xor("email", "phone")
    .messages({
      "object.missing": "Either email or phone is required.",
      "object.xor": "Please provide either email or phone, not both.",
    });

  return schema.validate(data);
};

module.exports = {
  validateAuth,
};

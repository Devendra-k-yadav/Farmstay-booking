const Joi = require("joi");

const validateRequestOTP = (data) => {
  const schmea = Joi.object({
    email: Joi.string().email().min(6).max(254).optional(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).optional(),
    type: Joi.string().valid("login", "register").required(),
  })
    .xor("email", "phone")
    .messages({
      "object.missing": "Either email or phone is required.",
      "object.xor": "Please provide either email or phone, not both.",
    });

  return schmea.validate(data);
};

const validateVerifyOTP = (data) => {
  const schema = Joi.object({
    email: Joi.string().email().optional(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).optional(),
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
  validateRequestOTP,
  validateVerifyOTP,
};

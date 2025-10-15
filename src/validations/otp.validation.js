const Joi = require("joi");

const validateRequestOTP = (data) => {
  const schmea = Joi.object({
    email: Joi.string().email().min(6).max(254).optional(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).optional(),
  }).xor("email", "phone");

  return schmea.validate(data);
};

const validateVerifyOTP = (data) => {
  const schema = Joi.object({
    email: Joi.string().email().optional(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).optional(),
    otp: Joi.string().length(6).required(),
  }).xor("email", "phone");

  return schema.validate(data);
};

module.exports = {
  validateRequestOTP,
  validateVerifyOTP,
};

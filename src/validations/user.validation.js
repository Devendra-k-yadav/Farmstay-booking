const Joi = require("joi");

const validateUserRegistration = (data) => {
  const schema = Joi.object({
    firstName: Joi.string().trim().min(2).max(50).required(),
    lastName: Joi.string().trim().min(2).max(50).required(),
    dateOfBirth: Joi.date().iso().required(),
    phone: Joi.string()
      .pattern(/^[0-9]{10}$/)
      .optional(),
    email: Joi.string().email().min(6).max(254).optional(),
  })
    .xor("email", "phone")
    .messages({
      "object.missing": "Either email or phone is required.",
      "object.xor": "Please provide either email or phone, not both.",
    });

  return schema.validate(data);
};

const validateCreateSubUser = (data) => {
  const schema = Joi.object({
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50).required(),
    phone: Joi.string()
      .pattern(/^[0-9]{10}$/)
      .optional(),
    email: Joi.string().email().min(6).max(254).optional(),
  }).or("email", "phone");

  return schema.validate(data);
};

module.exports = {
  validateUserRegistration,
  validateCreateSubUser,
};

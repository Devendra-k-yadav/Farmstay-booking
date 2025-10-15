const Joi = require("joi");

const validateRegisterUser = (data) => {
  const schema = Joi.object({
    firstName: Joi.string().trim().min(2).max(50).required(),
    lastName: Joi.string().trim().min(2).max(50).required(),
    dateOfBirth: Joi.date().iso().required(),
    phone: Joi.string().pattern(/^[0-9]{10}$/).optional(),
    email: Joi.string().email().min(6).max(254).optional(),
    password: Joi.string().min(6).max(1024).required(),
  }).or("email", "phone");

  return schema.validate(data);
};

// Login with Email
const validateLoginWithEmail = (data) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  });

  return schema.validate(data);
};

// Login with Phone (OTP login)
const validateLoginWithPhone = (data) => {
  const schema = Joi.object({
    phone: Joi.string().pattern(/^[0-9]{10}$/).required(),
  });

  return schema.validate(data);
};

// Forgot Password (Email)
const validateForgotPassword = (data) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
  });

  return schema.validate(data);
};

// Reset Password
const validateResetPassword = (data) => {
  const schema = Joi.object({
    password: Joi.string().min(6).max(1024).required(),
  });

  return schema.validate(data);
};

module.exports = {
  validateRegisterUser,
  validateLoginWithEmail,
  validateLoginWithPhone,
  validateForgotPassword,
  validateResetPassword,
};

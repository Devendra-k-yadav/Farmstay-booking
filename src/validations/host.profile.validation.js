const Joi = require("joi");

const addressSchema = Joi.object({
  line1: Joi.string().trim().min(3).max(200).optional(),
  line2: Joi.string().trim().max(200).allow("", null).optional(),
  city: Joi.string().trim().min(2).max(100).optional(),
  state: Joi.string().trim().min(2).max(100).optional(),
  country: Joi.string().trim().min(2).max(100).optional(),
  zipCode: Joi.string().trim().min(3).max(15).optional(),
});

const bankDetailsSchema = Joi.object({
  accountHolderName: Joi.string().trim().min(3).max(150).optional(),

  accountNumber: Joi.string()
    .trim()
    .pattern(/^[0-9]{5,30}$/)
    .message("Account number must be 5–30 digits")
    .optional(),

  ifscCode: Joi.string()
    .trim()
    .pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/i)
    .message("Invalid IFSC code format")
    .optional(),

  bankName: Joi.string().trim().min(2).max(100).optional(),
});

const aboutHostSchema = Joi.string().trim().min(10).max(1500).optional();

const validateCreateHostProfile = (data) => {
  const schema = Joi.object({
    address: addressSchema.optional(),
    bankDetails: bankDetailsSchema.optional(),
    aboutHost: aboutHostSchema.optional(),
  }).min(1);

  return schema.validate(data);
};

const validateUpdateHostProfile = (data) => {
  const schema = Joi.object({
    address: addressSchema.optional(),
    bankDetails: bankDetailsSchema.optional(),
    aboutHost: aboutHostSchema.optional(),
  }).min(1);

  return schema.validate(data);
};

module.exports = {
  validateCreateHostProfile,
  validateUpdateHostProfile,
};

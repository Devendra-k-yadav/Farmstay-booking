const Joi = require("joi");

const addressSchema = Joi.object({
  line1: Joi.string().trim().min(3).max(200).required(),
  line2: Joi.string().trim().max(200).allow("", null).optional(),
  city: Joi.string().trim().min(2).max(100).required(),
  state: Joi.string().trim().min(2).max(100).required(),
  country: Joi.string().trim().min(2).max(100).required(),
  zipCode: Joi.string().trim().min(3).max(15).required(),
});

const bankDetailsSchema = Joi.object({
  accountHolderName: Joi.string().trim().min(3).max(150).required(),

  accountNumber: Joi.string()
    .trim()
    .pattern(/^[0-9]{5,30}$/)
    .message("Account number must be 5–30 digits")
    .required(),

  ifscCode: Joi.string()
    .trim()
    .pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/i)
    .message("Invalid IFSC code format")
    .required(),

  bankName: Joi.string().trim().min(2).max(100).required(),
});

const aboutHostSchema = Joi.string().trim().min(10).max(1500).required();

const validateCreateHostAccount = (data) => {
  const schema = Joi.object({
    address: addressSchema.required(),
    bankDetails: bankDetailsSchema.required(),
    aboutHost: aboutHostSchema.required(),
  });

  return schema.validate(data);
};

const validateUpdateHostAccount = (data) => {
  const schema = Joi.object({
    address: addressSchema.optional(),
    bankDetails: bankDetailsSchema.optional(),
    aboutHost: Joi.string().trim().min(10).max(1500).optional(),
  }).min(1);

  return schema.validate(data);
};

module.exports = {
  validateCreateHostAccount,
  validateUpdateHostAccount,
};

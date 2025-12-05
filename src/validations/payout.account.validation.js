const Joi = require("joi");

const bankDetailsSchema = Joi.object({
  accountHolderName: Joi.string().trim().min(3).max(150).required(),
  accountNumber: Joi.string()
    .trim()
    .pattern(/^[0-9]{5,30}$/)
    .required(),
  ifscCode: Joi.string()
    .trim()
    .pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/i)
    .required(),
  bankName: Joi.string().trim().min(2).max(100).required(),
});

const validateCreatePayout = (data) => {
  return Joi.object({
    bankDetails: bankDetailsSchema.required(),
  }).validate(data);
};

const validateUpdatePayout = (data) => {
  return Joi.object({
    bankDetails: bankDetailsSchema.optional(),
  }).min(1).validate(data);
};

const validatePayoutStatusUpdate = (data) => {
  const schema = Joi.object({
    status: Joi.string().valid("pending", "approved", "rejected").required(),
    rejectionReason: Joi.string().trim().allow(null, "").when("status", {
      is: "rejected",
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
  });

  return schema.validate(data);
};

module.exports = {
  validateCreatePayout,
  validateUpdatePayout,
  validatePayoutStatusUpdate,
};

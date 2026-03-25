const Joi = require("joi");

const KYC_DOCUMENT_TYPES = ["aadhaar", "pan", "passport", "driver_license"];

const baseKycSchema = {
  documentType: Joi.string()
    .valid(...KYC_DOCUMENT_TYPES)
    .required(),
  documentNumber: Joi.string().trim().required(),
  status: Joi.string().valid("pending", "approved", "rejected").optional(),
  rejectionReason: Joi.string().trim().allow(null, "").optional(),
};

const isAdult = (dob) => {
  const age = new Date().getFullYear() - new Date(dob).getFullYear();
  return age >= 18;
};

const validateCreateKyc = (data) => {
  const schema = Joi.object({
    ...baseKycSchema,

    fullName: Joi.string().min(2).required(),

    dateOfBirth: Joi.date().iso().required().custom((value, helpers) => {
      if (!isAdult(value)) {
        return helpers.message("User must be at least 18 years old");
      }
      return value;
    }),

    panNumber: Joi.string()
      .length(10)
      .pattern(/[A-Z]{5}[0-9]{4}[A-Z]{1}/)
      .required(),

    aadhaarNumber: Joi.string()
      .length(12)
      .pattern(/^[0-9]{12}$/)
      .required(),
  });

  return schema.validate(data);
};

const validateUpdateKyc = (data) => {
  const schema = Joi.object({
    documentType: Joi.string()
      .valid(...KYC_DOCUMENT_TYPES)
      .optional(),

    documentNumber: Joi.string().trim().optional(),

    // ✅ ADD THESE FIELDS
    fullName: Joi.string().min(2).optional(),

    dateOfBirth: Joi.date().iso().optional().custom((value, helpers) => {
      if (!isAdult(value)) {
        return helpers.message("User must be at least 18 years old");
      }
      return value;
    }),

    panNumber: Joi.string()
      .length(10)
      .pattern(/[A-Z]{5}[0-9]{4}[A-Z]{1}/)
      .optional(),

    aadhaarNumber: Joi.string()
      .length(12)
      .pattern(/^[0-9]{12}$/)
      .optional(),
  });

  return schema.validate(data);
};

const validateUpdateKycByAdmin = (data) => {
  const schema = Joi.object({
    status: Joi.string().valid("pending", "approved", "rejected").optional(),
    rejectionReason: Joi.string().trim().allow(null, "").optional(),
  });

  return schema.validate(data);
};

module.exports = {
  validateCreateKyc,
  validateUpdateKyc,
  validateUpdateKycByAdmin,
};

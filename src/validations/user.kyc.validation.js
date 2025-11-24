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

const validateCreateKyc = (data) => {
  const schema = Joi.object({ ...baseKycSchema });

  return schema.validate(data);
};

const validateUpdateKyc = (data) => {
  const schema = Joi.object({
    documentType: Joi.string()
      .valid(...KYC_DOCUMENT_TYPES)
      .optional(),
    documentNumber: Joi.string().trim().optional(),
  }).min(1);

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

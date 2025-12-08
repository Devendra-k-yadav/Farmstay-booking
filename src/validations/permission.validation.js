const Joi = require("joi");

const validateCreatePermission = (data) => {
  const schema = Joi.object({
    module: Joi.string().trim().uppercase().min(2).max(50).required(),

    roleType: Joi.string().valid("admin", "host").required(),

    actions: Joi.array()
      .items(
        Joi.object({
          key: Joi.string().trim().uppercase().min(2).max(100).required(),
          label: Joi.string().trim().min(2).max(100).required(),
        })
      )
      .min(1)
      .required(),
  });

  return schema.validate(data);
};

const validateUpdatePermission = (data) => {
  const schema = Joi.object({
    module: Joi.string().trim().uppercase().min(2).max(50).optional(),

    roleType: Joi.string().valid("admin", "host").optional(),

    actions: Joi.array()
      .items(
        Joi.object({
          key: Joi.string().trim().uppercase().min(2).max(100).required(),
          label: Joi.string().trim().min(2).max(100).required(),
        })
      )
      .optional(),
  });

  return schema.validate(data);
};

module.exports = { validateCreatePermission, validateUpdatePermission };

const Joi = require("joi");

const validateCreatePermission = (data) => {
  const schema = Joi.object({
    module: Joi.string().trim().uppercase().min(2).max(50).required(),

    roleType: Joi.string().valid("sub-admin", "sub-host").required(),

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

    roleType: Joi.string().valid("sub-admin", "sub-host").optional(),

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

const validatePermissionUpdate = (data) => {
  const schema = Joi.object({
    userId: Joi.objectId().required(),

    permissions: Joi.array()
      .items(Joi.string().trim().uppercase().min(2).max(100))
      .min(1)
      .required(),
  });

  return schema.validate(data);
};

module.exports = {
  validateCreatePermission,
  validateUpdatePermission,
  validatePermissionUpdate,
};

const Joi = require("joi");

const validateToken = (data) => {
  const schema = Joi.object({
    refreshToken: Joi.string().min(100).max(1000).required(),
  });

  return schema.validate(data);
};

module.exports = { validateToken };

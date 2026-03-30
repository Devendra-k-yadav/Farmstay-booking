const validator = (schemaOrFn) => {
  return (req, res, next) => {
    let result;

    if (schemaOrFn && typeof schemaOrFn.validate === "function") {
      result = schemaOrFn.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });
    } else if (typeof schemaOrFn === "function") {
      result = schemaOrFn(req.body);
    } else {
      return res.status(500).json({
        success: false,
        message: "Invalid validation schema/function provided",
      });
    }

    const { error, value } = result;

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details?.[0]?.message || "Validation error",
      });
    }

    if (value) req.body = value;

    next();
  };
};

module.exports = validator;

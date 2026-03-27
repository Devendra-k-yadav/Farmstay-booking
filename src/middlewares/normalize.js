const normalizeFieldsToArray = (fields = []) => {
  return (req, res, next) => {
    fields.forEach((field) => {
      let value = req.body[field];

      if (!value) return;

      // already array
      if (Array.isArray(value)) return;

      // try JSON parse
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          req.body[field] = parsed;
          return;
        }
      } catch (e) {}

      // comma-separated string
      if (typeof value === "string" && value.includes(",")) {
        req.body[field] = value.split(",").map((v) => v.trim());
        return;
      }

      // fallback → single value to array
      req.body[field] = [value];
    });

    next();
  };
};

module.exports = normalizeFieldsToArray;

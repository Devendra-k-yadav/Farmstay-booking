const {
  stepPropertyDetailsSchema,
  stepLocationSchema,
  stepAmenitiesSchema,
  stepPhotoTourSchema,
  stepPricingSchema,
  stepRulesSchema,
} = require("../validations/farmhouse.validation");

const validator = require("./validator");

const validateStep = (req, res, next) => {
  let step = req.params.stepName;

  if (!step) {
    return res.status(400).json({ success: false, message: "Step name is required" });
  }

  // normalize (kebab-case → snake_case)
  if (step === "property-details") {
    step = "property_details";
  }

  if (step === "photo-tour") {
    step = "photo_tour";
  }

  const stepSchemas = {
    property_details: stepPropertyDetailsSchema,
    location: stepLocationSchema,
    amenities: stepAmenitiesSchema,
    photo_tour: stepPhotoTourSchema,
    pricing: stepPricingSchema,
    rules: stepRulesSchema,
  };

  const schema = stepSchemas[step];

  if (!schema) {
    return res.status(400).json({ success: false, message: `Invalid step: ${step}` });
  }

  // overwrite normalized step
  req.params.stepName = step;

  return validator(schema)(req, res, next);
};

module.exports = validateStep;

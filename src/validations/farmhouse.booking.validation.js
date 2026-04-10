const Joi = require("joi");

const BOOKING_STATUS = ["pending", "confirmed", "cancelled", "completed"];
const PAYMENT_STATUS = ["pending", "paid", "failed", "refunded"];


const validateCreateBooking = (data) => {
  const schema = Joi.object({
    // farmhouseId: Joi.string().hex().length(24).required(),
    listingId: Joi.string().hex().length(24).required(),

    checkIn: Joi.date().iso().required(),

    checkOut: Joi.date().iso().greater(Joi.ref("checkIn")).required(),

    guests: Joi.object({
      adults: Joi.number().min(1).default(1),
      children: Joi.number().min(0).default(0),
    }).optional(),

    specialRequests: Joi.string().trim().allow("", null).optional(),
  });

  return schema.validate(data);
};


const validateCancelBooking = (data) => {
  const schema = Joi.object({
    cancellationReason: Joi.string().trim().allow("", null).optional(),
  });

  return schema.validate(data);
};

// -----------------------------
// ADMIN STATUS UPDATE
// -----------------------------
const validateUpdateBookingStatus = (data) => {
  const schema = Joi.object({
    status: Joi.string()
      .valid(...BOOKING_STATUS)
      .optional(),
    paymentStatus: Joi.string()
      .valid(...PAYMENT_STATUS)
      .optional(),
  });

  return schema.validate(data);
};

module.exports = {
  validateCreateBooking,
  validateCancelBooking,
  validateUpdateBookingStatus,
};

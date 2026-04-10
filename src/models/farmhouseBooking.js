const mongoose = require("mongoose");

const farmhouseBookingSchema = new mongoose.Schema(
  {
    // Who booked
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Which farmhouse
    // farmhouseId: {
    //   type: mongoose.Schema.Types.ObjectId,
    //   ref: "Farmhouse",
    //   required: true,
    //   index: true,
    // },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      index: true,
    },

    // Stay Dates
    checkIn: {
      type: Date,
      required: true,
      index: true,
    },

    checkOut: {
      type: Date,
      required: true,
      index: true,
    },

    nights: {
      type: Number,
      required: true,
    },

    // Pricing
    pricePerNight: {
      type: Number,
      required: true,
    },

    totalPrice: {
      type: Number,
      required: true,
    },

    discountAmount: {
      type: Number,
      default: 0,
    },

    finalAmount: {
      type: Number,
      required: true,
    },

    // Payment
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      index: true,
    },

    paymentId: {
      type: String, // Razorpay / Stripe txn id
    },

    paymentMethod: {
      type: String,
      enum: ["razorpay", "stripe", "cash", "wallet"],
    },

    paidAt: Date,

    // Booking Status
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
      index: true,
    },

    // Cancellation
    cancelledAt: Date,
    cancelledBy: {
      type: String,
      enum: ["user", "admin"],
    },
    cancellationReason: String,

    refundAmount: {
      type: Number,
      default: 0,
    },

    // Additional Info
    guests: {
      adults: { type: Number, default: 1 },
      children: { type: Number, default: 0 },
    },

    specialRequests: String,

    // Soft delete (optional)
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);


// INDEX FOR DATE OVERLAP PERFORMANCE

farmhouseBookingSchema.index({
  // farmhouseId: 1,
  listingId: 1,
  checkIn: 1,
  checkOut: 1,
  status: 1,
});

module.exports = {
  FarmhouseBooking: mongoose.model("FarmhouseBooking", farmhouseBookingSchema),
};

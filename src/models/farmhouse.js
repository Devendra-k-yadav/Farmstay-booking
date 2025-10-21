const mongoose = require("mongoose");

const imageSchmea = new mongoose.Schema({
  url: { type: String, required: true },
  isPrimary: { type: Boolean, default: false },
});

const farmhouseSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    location: {
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, required: true },
      zipCode: { type: String },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    pricePerNight: {
      type: Number,
      required: true,
      min: 0,
    },
    capacityDetails: {
      adults: { type: Number, required: true, min: 1, max: 20 }, // 13+
      children: { type: Number, required: true, min: 0, max: 15 }, // 2–12
      infants: { type: Number, required: true, min: 0, max: 10 }, // <2
      pets: { type: Number, required: true, min: 0, max: 5 }, // number of pets allowed
    },
    amenities: [
      {
        type: String,
        enum: [
          "pool",
          "wifi",
          "parking",
          "kitchen",
          "air_conditioning",
          "tv",
          "garden",
          "bbq",
          "pets_allowed",
          "indoor_games",
        ],
      },
    ],
    images: {
      type: [imageSchmea],
      require: true,
    },
    status: {
      type: String,
      enum: ["pending", "active", "inactive", "rejected"],
      default: "pending", // Admin approval required
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexes for better search performance
farmhouseSchema.index({ "location.city": 1, pricePerNight: 1 });
farmhouseSchema.index({ name: "text", description: "text" });

module.exports.Farmhouse = mongoose.model("Farmhouse", farmhouseSchema);

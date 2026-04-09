const Joi = require("joi");
Joi.objectId = require("joi-objectid")(Joi);
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const errorHandler = require("./middlewares/errorHandler");
const corsOptions = require("./config/corsConfig");
// const verifyHeaders = require("./middlewares/verifyHeaders");

const otpRoute = require("./routes/otp.routes");
const userRoute = require("./routes/user.routes");
const authRoute = require("./routes/auth.routes");
const wishlistRoute = require("./routes/wishlist.routes");
const farmhouseRoute = require("./routes/farmhouse.routes");
const farmhouseBookingRoute = require("./routes/farmhouse.booking.routes");
const farmhouseReviewRoute = require("./routes/farmhouse.review.routes");

// host routes
const hostFarmhouseRoute = require("./routes/host/farmhouse.routes");
const hostKycRoute = require("./routes/host/kyc.routes");
const hostPayoutRoute = require("./routes/host/payout.routes");
const hostSubUserRoute = require("./routes/host/subhost.routes");
const hostPermissionMasterRoute = require("./routes/host/permission.master.routes");
const farmhouseHostBookingRoute = require("./routes/host/farmhouse.booking.routes");
const onboardingRoute = require("./routes/host/onboarding.routes");
const listingRoute = require("./routes/host/listing.routes");

const listingCalendarRoute = require("./routes/host/listingCalendar.routes");

// admin routes
const adminUserRoute = require("./routes/admin/user.routes");
const adminUserKycRoute = require("./routes/admin/kyc.routes");
const adminPayoutRoute = require("./routes/admin/payout.routes");
const adminFarmhouseRoute = require("./routes/admin/farmhouse.routes");
const adminSubUserRoute = require("./routes/admin/subadmin.routes");
const adminPermissionMasterRoute = require("./routes/admin/permission.master.routes");
const farmhouseAdminBookingRoute = require("./routes/admin/farmhouse.booking.routes");
const adminListingRoute = require("./routes/admin/listing.routes");

// ✅ keep only this (removed duplicate usage)
const adminHostRoutes = require("./routes/admin/host.routes");

const app = express();

// Middlewares
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// app.use(verifyHeaders);

if (process.env.NODE_ENV === "development") {
  const morgan = require("morgan");
  app.use(morgan("dev"));
}

// API Routes
app.use("/api/v1/otp", otpRoute);
app.use("/api/v1/users", userRoute);
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/wishlist", wishlistRoute);
app.use("/api/v1/farmhouses", farmhouseRoute);
app.use("/api/v1/bookings", farmhouseBookingRoute);
app.use("/api/v1/reviews", farmhouseReviewRoute); // ✅ FIXED

// host API's
app.use("/api/v1/host/kyc", hostKycRoute);
app.use("/api/v1/host/payout", hostPayoutRoute);
app.use("/api/v1/host/farmhouse", hostFarmhouseRoute);
app.use("/api/v1/host/sub-hosts", hostSubUserRoute);
app.use("/api/v1/host/permissions", hostPermissionMasterRoute);
app.use("/api/v1/host/bookings", farmhouseHostBookingRoute);
app.use("/api/v1/host/onboarding", onboardingRoute); // ✅ FIXED
app.use("/api/v1/host/listing", listingRoute); // ✅ FIXED

app.use("/api/v1/host/listing-calendar", listingCalendarRoute);

// admin API's
app.use("/api/v1/admin/users", adminUserRoute);
app.use("/api/v1/admin/hosts", adminHostRoutes); // ✅ FIXED
app.use("/api/v1/admin/kyc", adminUserKycRoute);
app.use("/api/v1/admin/payout", adminPayoutRoute);
app.use("/api/v1/admin/farmhouse", adminFarmhouseRoute);
app.use("/api/v1/admin/sub-admins", adminSubUserRoute);
app.use("/api/v1/admin/permissions", adminPermissionMasterRoute);
app.use("/api/v1/admin/bookings", farmhouseAdminBookingRoute);
app.use("/api/v1/admin/listing", adminListingRoute); // ✅ FIXED

// Global error handler
app.use(errorHandler);

module.exports = app;
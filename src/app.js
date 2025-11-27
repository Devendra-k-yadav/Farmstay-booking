const Joi = require("joi");
Joi.objectId = require("joi-objectid")(Joi);
const express = require("express");
const cors = require("cors");
const errorHandler = require("./middlewares/errorHandler");
const corsOptions = require("./config/corsConfig");
const verifyHeaders = require("./middlewares/verifyHeaders");

const otpRoute = require("./routes/otp.routes");
const userRoute = require("./routes/user.routes");
const authRoute = require("./routes/auth.routes");

// host routes
const hostFarmhouseRoute = require("./routes/host/farmhouse.route");
const hostKycRoute = require("./routes/host/kyc.routes");
const hostAccountRoute = require("./routes/host/account.route");

// admin routes
const adminUserKycRoute = require("./routes/admin/kyc.routes");

const app = express();

// Middlewares
app.use(verifyHeaders);
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === "development") {
  const morgan = require("morgan");
  app.use(morgan("dev"));
}

// API Routes
app.use("/api/otp", otpRoute);
app.use("/api/users", userRoute);
app.use("/api/auth", authRoute);

// host API's
app.use("/api/host/kyc", hostKycRoute);
app.use("/api/host/account", hostAccountRoute);
app.use("/api/host/farmhouse", hostFarmhouseRoute);

// admin API's
app.use("/api/admin/kyc", adminUserKycRoute);

// Global error handler
app.use(errorHandler);

module.exports = app;

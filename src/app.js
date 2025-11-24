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
const userKycRoute = require("./routes/user.kyc.routes");
const farmhouseRoute = require("./routes/farmhouse.routes");

// admin routes
const adminUserKycRoute = require("./routes/admin/user.kyc.routes");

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
app.use("/api/farmhouse", farmhouseRoute);
app.use("/api/kyc", userKycRoute);

app.use("/api/admin/kyc", adminUserKycRoute);

// Global error handler
app.use(errorHandler);

module.exports = app;

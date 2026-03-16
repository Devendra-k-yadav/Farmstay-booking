const allowedOrigins = ["http://localhost:3000", "https://1d859d9m-3000.inc1.devtunnels.ms"];

const corsOptions = {
  origin: function (origin, callback) {
    console.log("🌐 Origin:", origin);

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log("❌ Blocked by CORS:", origin);
      callback(new Error("Not allowed by CORS"));
    }
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "x-api-key",
    "device-type",
    "Accept",
    "Origin",
    "ngrok-skip-browser-warning",
  ],

  exposedHeaders: [
    "Content-Type",
    "Authorization",
  ],
};

module.exports = corsOptions;
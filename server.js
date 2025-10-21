const http = require("http");
const app = require("./src/app");
const connectDb = require("./src/config/db");
const loadEnv = require("./src/utils/loadEnv");
const vaultInit = require("./src/config/vaultConfig");

(async () => {
  try {
    console.log("🚀 Starting server initialization...");

    await vaultInit();
    loadEnv();

    await connectDb();
    

    const PORT = process.env.PORT || 9000;
    const server = http.createServer(app);

    app.get("/", (req, res) => {
      res.json({ success: true, message: "Server is running!" });
    });

    server.listen(PORT, () => {
      console.log(`✅ Server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error("❌ Startup error:", err);
    process.exit(1);
  }
})();

const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

const loadEnv = () => {
  const env = process.env.NODE_ENV || "development";
  const envFile = `.env.${env}`;
  const envPath = path.resolve(process.cwd(), envFile);
  const defaultEnvPath = path.resolve(process.cwd(), ".env");

  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    console.log(`✅ Loaded environment from ${envFile}`);
  } else if (fs.existsSync(defaultEnvPath)) {
    dotenv.config({ path: defaultEnvPath });
    console.log(`⚠️ ${envFile} not found. Loaded default .env`);
  } else {
    console.warn(`⚠️ No environment file found. Environment variables must be set externally.`);
  }
};

module.exports = loadEnv;

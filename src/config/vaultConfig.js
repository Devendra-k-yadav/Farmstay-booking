require("dotenv").config({ path: ".env.vault" });
const vault = require("node-vault");
const fs = require("fs");
const path = require("path");

const VAULT_ADDR = process.env.VAULT_ADDR;
const VAULT_ROLE_ID = process.env.VAULT_ROLE_ID;
const VAULT_SECRET_ID = process.env.VAULT_SECRET_ID;

if (!VAULT_ADDR || !VAULT_ROLE_ID || !VAULT_SECRET_ID) {
  console.error("❌ Missing required Vault environment variables (VAULT_ADDR, VAULT_ROLE_ID, VAULT_SECRET_ID).");
  process.exit(1);
}

const vaultClient = vault({
  apiVersion: "v1",
  endpoint: VAULT_ADDR,
});

module.exports = async () => {
  try {
    console.log("🔑 Logging into Vault...");

    // Step 1: AppRole login (custom mount path)
    const loginResult = await vaultClient.write("auth/resort/login", {
      role_id: VAULT_ROLE_ID,
      secret_id: VAULT_SECRET_ID,
    });

    vaultClient.token = loginResult.auth.client_token;
    console.log("✅ Vault login successful!");

    // Step 2: Fetch secret dynamically based on environment
    const env = process.env.NODE_ENV || "development";
    const secretPath = `resort/data/${env}`;
    console.log(`📥 Fetching secret from Vault: ${secretPath}`);

    const result = await vaultClient.read(secretPath);
    const secretData = result.data.data;

    console.log("✅ Secret fetched successfully!");
    console.log("🔍 Keys:", Object.keys(secretData));

    // Step 3: Build .env.{env} content
    let envContent = "";
    for (const [key, value] of Object.entries(secretData)) {
      envContent += `${key}="${value}"\n`;
    }

    const envPath = path.resolve(process.cwd(), `.env.${env}`);

    // Step 4: Remove existing .env file (if exists)
    if (fs.existsSync(envPath)) {
      console.log(`🗑️  Existing .env.${env} file found — deleting...`);
      fs.unlinkSync(envPath);
    }

    // Step 5: Write new .env file
    fs.writeFileSync(envPath, envContent, "utf8");
    console.log(`✅ New .env.${env} file created successfully!\n`);
  } catch (err) {
    console.error("❌ Vault error:", err.response?.data || err.message);
    process.exit(1);
  }
};

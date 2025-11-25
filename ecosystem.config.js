module.exports = {
  apps: [
    {
      name: "rent-a-desk",
      script: "server.js",
      env_development: {
        NODE_ENV: "development",
      },
      env_test: {
        NODE_ENV: "test",
      },
      env_production: {
        NODE_ENV: "production",
      },
    },
  ],
};""
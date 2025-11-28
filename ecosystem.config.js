module.exports = {
  apps: [
    {
      name: "farmstay",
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
const app = require("./app");
const config = require("./config");
const { initDb } = require("./db");

async function bootstrap() {
  await initDb();

  app.listen(config.port, config.host, () => {
    console.log(`Backend running at ${config.baseUrl}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to start backend:", error);
  process.exit(1);
});

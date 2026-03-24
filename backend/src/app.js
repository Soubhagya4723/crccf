const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const config = require("./config");
const publicRoutes = require("./routes/publicRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

app.use(
  cors({
    origin: config.frontendOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

app.get("/", (_req, res) => {
  res.json({
    message: "Resume Builder API",
    version: "1.0.0",
    health: `${config.baseUrl}/api/health`,
  });
});

app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({
    message: "Internal server error.",
  });
});

module.exports = app;


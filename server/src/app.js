const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth.routes");
const forecastRoutes = require("./routes/forecast.routes");
const weatherImpactRoutes = require("./routes/weatherImpact.routes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Energy Forecast Demo API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/forecast", forecastRoutes);
app.use("/api/weather-impact", weatherImpactRoutes);

module.exports = app;
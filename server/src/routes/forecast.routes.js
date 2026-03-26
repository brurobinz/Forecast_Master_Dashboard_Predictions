const express = require("express");
const {
  getForecastSessions,
  getForecastData,
  getFeatureImportance,
  getNext72hForecastController,
} = require("../controllers/forecast.controller");

const router = express.Router();

router.get("/sessions", getForecastSessions);
router.get("/", getForecastData);
router.get("/feature-importance", getFeatureImportance);
router.get("/next-72h", getNext72hForecastController);
module.exports = router;
const express = require("express");
const {
  getOverview,
  getScatter,
  getGrouped,
} = require("../controllers/weatherImpact.controller");

const router = express.Router();

router.get("/overview", getOverview);
router.get("/scatter", getScatter);
router.get("/grouped", getGrouped);

module.exports = router;
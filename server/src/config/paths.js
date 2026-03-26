const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "../..");

const ARTIFACTS_DIR = path.join(ROOT_DIR, "artifacts");
const MODELS_DIR = path.join(ARTIFACTS_DIR, "models");
const REPORTS_DIR = path.join(ARTIFACTS_DIR, "reports");
const INPUTS_DIR = path.join(ARTIFACTS_DIR, "inputs");
const PYTHON_DIR = path.join(__dirname, "../python");
module.exports = {
  ROOT_DIR,
  ARTIFACTS_DIR,
  MODELS_DIR,
  REPORTS_DIR,
  INPUTS_DIR,
  PYTHON_DIR,
  WEATHER_CSV_PATH: path.join(ROOT_DIR, "data", "df_fe_24h_multistep.csv"),
};
const fs = require("fs");
const Papa = require("papaparse");

function readCsv(filePath) {
  const csvText = fs.readFileSync(filePath, "utf8");
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  });

  if (parsed.errors?.length) {
    console.error("CSV parse errors:", parsed.errors.slice(0, 5));
  }

  return parsed.data;
}

function toNumber(x) {
  if (x == null) return null;
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
}

module.exports = {
  readCsv,
  toNumber,
};
function isValidNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return null;
  return Number(value.toFixed(digits));
}

function pearsonCorrelation(x, y) {
  const pairs = [];
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) {
    if (isValidNumber(x[i]) && isValidNumber(y[i])) {
      pairs.push([x[i], y[i]]);
    }
  }

  if (pairs.length < 2) return null;

  const xs = pairs.map((p) => p[0]);
  const ys = pairs.map((p) => p[1]);

  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < xs.length; i += 1) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }

  const denominator = Math.sqrt(denomX * denomY);
  if (!denominator) return null;

  return numerator / denominator;
}

function average(values) {
  const valid = values.filter(isValidNumber);
  if (!valid.length) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function max(values) {
  const valid = values.filter(isValidNumber);
  if (!valid.length) return null;
  return Math.max(...valid);
}

module.exports = {
  isValidNumber,
  round,
  pearsonCorrelation,
  average,
  max,
};
const {
  getOverviewData,
  getScatterData,
  getGroupedData,
} = require("../utils/weatherImpact.utils");

exports.getOverview = async (req, res) => {
  try {
    const data = getOverviewData();
    return res.status(200).json(data);
  } catch (error) {
    console.error("getOverview error:", error.message);
    return res.status(500).json({
      message: "Không thể đọc dữ liệu phân tích thời tiết.",
      error: error.message,
    });
  }
};

exports.getScatter = async (req, res) => {
  try {
    const { factor = "temperature", limit = 1500 } = req.query;
    const data = getScatterData(factor, limit);
    return res.status(200).json(data);
  } catch (error) {
    console.error("getScatter error:", error.message);
    return res.status(500).json({
      message: "Không thể tạo dữ liệu scatter.",
      error: error.message,
    });
  }
};

exports.getGrouped = async (req, res) => {
  try {
    const data = getGroupedData();
    return res.status(200).json(data);
  } catch (error) {
    console.error("getGrouped error:", error.message);
    return res.status(500).json({
      message: "Không thể tạo dữ liệu nhóm.",
      error: error.message,
    });
  }
};
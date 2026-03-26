import axiosClient from "./axiosClient";

export const getForecastSessions = async ({
  model = "xgb",
  horizon = "24h",
}) => {
  const response = await axiosClient.get("/forecast/sessions", {
    params: { model, horizon },
  });
  return response.data;
};

export const getForecastData = async ({
  model = "xgb",
  horizon = "24h",
  session,
}) => {
  const response = await axiosClient.get("/forecast", {
    params: { model, horizon, session },
  });
  return response.data;
};

export const getFeatureImportance = async (params) => {
  const response = await axiosClient.get("/forecast/feature-importance", {
    params,
  });
  return response.data;
};

export const getForecast72h = async () => {
  const response = await axiosClient.get("/forecast/next-72h");
  return response.data;
};

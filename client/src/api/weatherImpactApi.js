import axiosClient from "./axiosClient";

export async function getWeatherOverview() {
  const res = await axiosClient.get("/weather-impact/overview");
  return res.data;
}

export async function getWeatherScatter(factor = "temperature") {
  const res = await axiosClient.get(`/weather-impact/scatter?factor=${factor}`);
  return res.data;
}

export async function getWeatherGrouped() {
  const res = await axiosClient.get("/weather-impact/grouped");
  return res.data;
}
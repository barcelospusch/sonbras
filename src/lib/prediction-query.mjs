import { readDynamicalFilter } from "./dynamical-filters.mjs";

export class PredictionQueryError extends Error {}

export function predictionSearchParams(site, filters) {
  const params = new URLSearchParams({
    latitude: String(site.latitude),
    longitude: String(site.longitude),
    radius: String(site.radiusKm),
    altitude: filters.altitude || String(site.minObservationAltitude),
    start: `${filters.start}T00:00:00Z`,
    end: `${filters.end}T23:59:59.999Z`,
    duration: filters.duration,
    drop: filters.drop,
    maxMagnitude: filters.maxMagnitude,
    maxUncertaintyKm: filters.maxUncertaintyKm,
    azimuthStart: filters.azimuthStart ?? "",
    azimuthEnd: filters.azimuthEnd ?? "",
    maxBodyMagnitude: filters.maxBodyMagnitude ?? "",
    maxStarMagnitudePerSecond: filters.maxStarMagnitudePerSecond ?? "",
    object: filters.object ?? "",
    gaiaId: filters.gaiaId ?? "",
    night: String(filters.night),
  });
  for (const key of ["dynamicalClass", "dynamicalSubclass"]) {
    for (const value of filters[key] ?? []) params.append(key, value);
  }
  return params;
}

/** @param {URLSearchParams} p */
export function parsePredictionQuery(p) {
  const latitude = Number(p.get("latitude")),
    longitude = Number(p.get("longitude"));
  const radius = Number(p.get("radius")),
    altitude = Number(p.get("altitude"));
  const duration = Number(p.get("duration") || 0),
    drop = Number(p.get("drop") || 0);
  const optionalNumber = (key) => {
    const value = p.get(key)?.trim();
    return value ? Number(value) : null;
  };
  const maxMagnitude = optionalNumber("maxMagnitude");
  const maxUncertaintyKm = optionalNumber("maxUncertaintyKm");
  const azimuthStart = optionalNumber("azimuthStart");
  const azimuthEnd = optionalNumber("azimuthEnd");
  const maxBodyMagnitude = optionalNumber("maxBodyMagnitude");
  const maxStarMagnitudePerSecond = optionalNumber("maxStarMagnitudePerSecond");
  const object = p.get("object")?.trim() ?? "";
  const gaiaId = p.get("gaiaId")?.trim() ?? "";
  const dynamicalClass = readDynamicalFilter(p, "dynamicalClass");
  const dynamicalSubclass = readDynamicalFilter(p, "dynamicalSubclass");
  if (gaiaId && !/^\d{1,19}$/.test(gaiaId)) {
    throw new PredictionQueryError("Informe o ID Gaia com até 19 dígitos.");
  }
  const start = p.get("start") || "",
    end = p.get("end") || "";
  const span = Date.parse(end) - Date.parse(start);
  if (
    ["latitude", "longitude", "radius", "altitude"].some(
      (key) => !p.get(key)?.trim(),
    ) ||
    ![latitude, longitude, radius, altitude, duration, drop, span].every(
      Number.isFinite,
    ) ||
    [maxMagnitude, maxBodyMagnitude, maxStarMagnitudePerSecond].some(
      (value) => value !== null && !Number.isFinite(value),
    ) ||
    [azimuthStart, azimuthEnd].some(
      (value) => value !== null && (!Number.isFinite(value) || value < 0 || value > 360),
    ) ||
    (maxUncertaintyKm !== null &&
      (!Number.isFinite(maxUncertaintyKm) || maxUncertaintyKm < 0)) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    radius <= 0 ||
    radius > 5000 ||
    altitude < 0 ||
    altitude > 90 ||
    duration < 0 ||
    drop < 0 ||
    span < 0 ||
    span > 93 * 86400000
  ) {
    throw new PredictionQueryError(
      "Verifique as coordenadas, os filtros e o período (máximo de 93 dias).",
    );
  }
  return {
    latitude,
    longitude,
    radius,
    altitude,
    duration,
    drop,
    start,
    end,
    maxMagnitude,
    maxUncertaintyKm,
    azimuthStart,
    azimuthEnd,
    maxBodyMagnitude,
    maxStarMagnitudePerSecond,
    object,
    gaiaId,
    dynamicalClass,
    dynamicalSubclass,
    includeWeather: p.get("includeWeather") === "true",
    night: p.get("night") !== "false",
  };
}


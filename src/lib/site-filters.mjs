import { readDynamicalFilter } from "./dynamical-filters.mjs";

const targetFilters = ["object", "gaiaId"];
const optionalFilters = [
  ...targetFilters,
  "maxMagnitude",
  "maxUncertaintyKm",
  "azimuthStart",
  "azimuthEnd",
  "maxBodyMagnitude",
];
const DAY_MS = 86400000;
const dayNumber = (date) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
const dateFromDay = (day) => new Date(day * DAY_MS).toISOString().slice(0, 10);

function oneMonthAfter(start) {
  const date = new Date(`${start}T00:00:00Z`);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + 2, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.toISOString().slice(0, 10);
}

/** @param {URLSearchParams} params
 * @param {{start:string,altitude:string,duration:string,drop:string,maxMagnitude:string,maxUncertaintyKm:string,night:boolean}} defaults
 */
export function readSiteFilters(params, defaults) {
  /** @param {string} key @param {string} fallback */
  const date = (key, fallback) => {
    const value = params.get(key);
    if (value === null) return fallback;
    if (value === "") return fallback;
    const instant = new Date(`${value}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(instant.getTime()) &&
      instant.toISOString().slice(0, 10) === value
      ? value
      : fallback;
  };
  /** @param {string} key @param {string} fallback */
  const numeric = (key, fallback) => {
    const value = params.get(key);
    return value === null
      ? fallback
      : value === "" || Number.isFinite(Number(value))
        ? value
        : fallback;
  };
  const start = date("startDate", defaults.start);
  const parsedEnd = date("endDate", oneMonthAfter(start || defaults.start));
  const end = start && parsedEnd
    ? dateFromDay(Math.max(dayNumber(start), Math.min(dayNumber(parsedEnd), dayNumber(start) + 92)))
    : parsedEnd;
  return {
    ...Object.fromEntries(targetFilters.map((key) => [key, params.get(key) ?? ""])),
    dynamicalClass: readDynamicalFilter(params, "dynamicalClass"),
    dynamicalSubclass: readDynamicalFilter(params, "dynamicalSubclass"),
    start,
    end,
    duration: numeric("duration", defaults.duration),
    drop: numeric("drop", defaults.drop),
    altitude: numeric("altitude", defaults.altitude),
    azimuthStart: numeric("azimuthStart", ""),
    azimuthEnd: numeric("azimuthEnd", ""),
    maxBodyMagnitude: numeric("maxBodyMagnitude", ""),
    maxMagnitude: numeric("maxMagnitude", defaults.maxMagnitude),
    maxUncertaintyKm: numeric("maxUncertaintyKm", defaults.maxUncertaintyKm),
    night: params.has("night")
      ? params.get("night") !== "false"
      : defaults.night,
  };
}

/** @param {URLSearchParams} params
 * @param {ReturnType<typeof readSiteFilters>} filters
 * @param {{altitude:string}} [defaults]
 */
export function writeSiteFilters(params, filters, defaults) {
  const next = new URLSearchParams(params);
  next.set("startDate", filters.start);
  next.set("endDate", filters.end);
  next.set("duration", filters.duration);
  next.set("drop", filters.drop);
  next.set("night", String(filters.night));
  next.delete("maxBodyMagnitudePerSecond");
  next.delete("maxStarMagnitudePerSecond");
  if (filters.altitude === defaults?.altitude) next.delete("altitude");
  else next.set("altitude", filters.altitude);
  for (const key of optionalFilters) {
    if (!filters[key]) next.delete(key);
    else next.set(key, filters[key]);
  }
  for (const key of ["dynamicalClass", "dynamicalSubclass"]) {
    next.delete(key);
    for (const value of filters[key] ?? []) next.append(key, value);
  }
  return next;
}

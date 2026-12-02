import test from "node:test";
import assert from "node:assert/strict";
import { readSiteFilters, writeSiteFilters } from "../src/lib/site-filters.mjs";
import {
  parsePredictionQuery,
  predictionSearchParams,
} from "../src/lib/prediction-query.mjs";

const defaults = {
  start: "2026-10-20",
  end: "2026-11-20",
  object: "",
  gaiaId: "",
  dynamicalClass: [],
  dynamicalSubclass: [],
  altitude: "20",
  azimuthStart: "",
  azimuthEnd: "",
  maxBodyMagnitude: "",
  duration: "0",
  drop: "0",
  maxMagnitude: "",
  maxUncertaintyKm: "",
  night: true,
};

test("the default end date is one calendar month after the start", () => {
  for (const [start, end] of [
    ["2026-01-31", "2026-02-28"],
    ["2028-01-31", "2028-02-29"],
    ["2026-12-20", "2027-01-20"],
  ]) {
    const filters = readSiteFilters(new URLSearchParams({ startDate: start }), defaults);
    assert.equal(filters.end, end);
  }
});

test("site filter URLs restore all fields, including zero and disabled nighttime", () => {
  const filters = {
    ...defaults,
    start: "2026-11-01",
    end: "2026-11-03",
    object: "1997 CU26",
    gaiaId: "6234567890123456789",
    dynamicalClass: ["Centaur", "Kuiper Belt Object"],
    dynamicalSubclass: ["Centaur", "KBO>Resonant>11:2"],
    altitude: "0",
    azimuthStart: "350",
    azimuthEnd: "20",
    maxBodyMagnitude: "0",
    duration: "1.5",
    drop: "2",
    maxMagnitude: "0",
    maxUncertaintyKm: "10",
    night: false,
  };
  const params = writeSiteFilters(
    new URLSearchParams("source=shared"),
    filters,
  );
  assert.equal(params.get("source"), "shared");
  assert.equal(params.get("startDate"), "2026-11-01");
  assert.equal(params.get("endDate"), "2026-11-03");
  assert.deepEqual(readSiteFilters(params, defaults), filters);
  const restored = readSiteFilters(params, defaults);
  const request = predictionSearchParams(
    {
      latitude: -25,
      longitude: -49,
      radiusKm: 200,
      minObservationAltitude: 20,
    },
    restored,
  );
  const query = parsePredictionQuery(request);
  for (const key of ["object", "gaiaId", "dynamicalClass", "dynamicalSubclass"]) {
    assert.deepEqual(query[key], filters[key]);
  }
  assert.equal(query.altitude, 0);
  assert.equal(query.azimuthStart, 350);
  assert.equal(query.azimuthEnd, 20);
  assert.equal(query.maxBodyMagnitude, 0);
  assert.equal(query.maxMagnitude, 0);
  assert.equal(query.night, false);
  assert.equal(query.duration, 1.5);
});

test("the selected period is capped at 93 inclusive days", () => {
  const filters = readSiteFilters(
    new URLSearchParams("startDate=2026-01-01&endDate=2026-04-30"),
    defaults,
  );
  assert.equal(filters.start, "2026-01-01");
  assert.equal(filters.end, "2026-04-03");

  const reversed = readSiteFilters(
    new URLSearchParams("startDate=2026-01-03&endDate=2026-01-01"),
    defaults,
  );
  assert.equal(reversed.end, reversed.start);
});

test("empty optional limits are removed without deleting unrelated parameters", () => {
  const params = writeSiteFilters(
    new URLSearchParams("maxMagnitude=15&maxUncertaintyKm=5&maxStarMagnitudePerSecond=2&source=shared"),
    defaults,
  );
  assert.equal(params.has("maxMagnitude"), false);
  assert.equal(params.has("maxUncertaintyKm"), false);
  assert.equal(params.has("maxStarMagnitudePerSecond"), false);
  assert.equal(params.get("source"), "shared");
  assert.deepEqual(readSiteFilters(params, defaults), defaults);
});

test("invalid or empty URL values fall back safely", () => {
  assert.deepEqual(
    readSiteFilters(
      new URLSearchParams(
        "startDate=2026-99-99&endDate=2026-02-30&duration=NaN&drop=Infinity",
      ),
      defaults,
    ),
    defaults,
  );
  const draft = { ...defaults, start: "", end: "", duration: "" };
  assert.equal(readSiteFilters(writeSiteFilters(new URLSearchParams(), draft), defaults).start, defaults.start);
  assert.equal(readSiteFilters(writeSiteFilters(new URLSearchParams(), draft), defaults).end, defaults.end);
  assert.equal(readSiteFilters(writeSiteFilters(new URLSearchParams(), draft), defaults).duration, "");
  assert.deepEqual(readSiteFilters(new URLSearchParams(), defaults), defaults);
});

test("the configured altitude stays the default when the site changes", () => {
  const params = writeSiteFilters(new URLSearchParams(), defaults, defaults);
  assert.equal(params.has("altitude"), false);
  assert.equal(readSiteFilters(params, { ...defaults, altitude: "35" }).altitude, "35");
});

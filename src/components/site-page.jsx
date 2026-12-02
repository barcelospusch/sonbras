"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import {
  AngleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  CheckCircleIcon,
  ClockIcon,
  QuestionIcon,
  WarningIcon,
  XCircleIcon,
  CrosshairIcon,
  FunnelSimpleIcon,
  GlobeHemisphereWestIcon,
  MapPinIcon,
  PencilSimpleIcon,
  BroadcastIcon,
  BinocularsIcon,
  TrendDownIcon,
  StarIcon,
  PlanetIcon,
} from "@phosphor-icons/react";
import { EventPastBadge } from "@/components/event-past-badge";
import { ShadowDot, ShadowLegend } from "@/components/shadow-dot";
import { tagLabels } from "@/lib/observations.mjs";
import { Shell } from "@/components/shell";
import { useApp } from "@/components/app-provider";
import { SiteForm } from "@/components/site-form";
import { number, utcDate } from "@/lib/format";
import { eventId } from "@/lib/observations.mjs";
import { readSiteFilters, writeSiteFilters } from "@/lib/site-filters.mjs";
import { predictionSearchParams } from "@/lib/prediction-query.mjs";
import { occultationQuality } from "@/lib/astronomy.mjs";
import { dynamicalOptions } from "@/lib/dynamical-filters.mjs";

const qualityIndicators = {
  poor: ["Ruim", XCircleIcon],
  fair: ["Razoável", WarningIcon],
  compatible: ["Compatível", CheckCircleIcon],
  unknown: ["Indeterminada", QuestionIcon],
};

function EventDurationQuality({ event, tooltipId }) {
  const { quality, duration, exposure, lower, upper } = occultationQuality(event);
  const [label, Icon] = qualityIndicators[quality];
  const seconds = (value) => value === null ? "Indisponível" : `${number(value, 2)} s`;

  return (
    <span className={`event-quality event-quality-${quality}`}>
      <Icon size={16} weight="fill" role="img" aria-label={`Qualidade: ${label}`} />
      <span id={tooltipId} role="tooltip" className="event-quality-tooltip">
        <span>Qualidade: {label}</span>
        <span>Duração prevista: {seconds(duration)}</span>
        <span>Exposição estimada: {seconds(exposure)}</span>
        <span>Faixa razoável: {lower === null ? "Indisponível" : `${number(lower, 2)} a ${number(upper, 2)} s`}</span>
      </span>
    </span>
  );
}

const targetFilters = [
  { name: "object", label: "Nome ou designação", placeholder: "Ex.: Ceres ou 1997 CU26" },
  { name: "gaiaId", label: "ID Gaia da estrela", inputMode: "numeric", pattern: "[0-9]{1,19}", placeholder: "ID completo" },
];

function DynamicalDropdown({ name, label, placeholder, selected, onChange }) {
  const dropdownRef = useRef(null);
  useEffect(() => {
    const dropdown = dropdownRef.current;
    const closeOutside = (event) => {
      if (!dropdown.contains(event.target)) dropdown.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  const selection = selected.length > 1 ? `${selected.length} selecionadas` : selected[0];
  return (
    <details
      ref={dropdownRef}
      className="prediction-multiselect"
      name="prediction-dynamical-filters"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          event.currentTarget.open = false;
        }
      }}
      onKeyDown={(event) => {
        const dropdown = event.currentTarget;
        if (event.key === "Escape" && dropdown.open) {
          event.stopPropagation();
          dropdown.open = false;
          dropdown.querySelector("summary").focus();
        }
      }}
    >
      <summary>
        <span>{label}</span>
        <span className="prediction-multiselect-value">
          <span>{selection || placeholder}</span>
          <CaretDownIcon size={16} aria-hidden="true" />
        </span>
      </summary>
      <div className="prediction-multiselect-options" role="group" aria-label={label}>
        {dynamicalOptions[name].map((option) => (
          <label key={option}>
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={(event) => onChange(option, event.target.checked)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </details>
  );
}
const horizonFilters = [
  { name: "altitude", label: "Altura mínima", min: 0, max: 90, step: 1 },
  { name: "azimuthStart", label: "Azimute inicial", min: 0, max: 360, step: 1 },
  { name: "azimuthEnd", label: "Azimute final", min: 0, max: 360, step: 1 },
];
const signalFilters = [
  { name: "duration", label: "Duração mínima (s)", min: 0, required: true },
  { name: "drop", label: "Queda mínima de magnitude", min: 0, required: true },
  { name: "maxMagnitude", label: "Magnitude máxima da estrela (G)" },
  { name: "maxBodyMagnitude", label: "Magnitude máxima do corpo" },
  {
    name: "maxUncertaintyKm",
    label: "Incerteza máxima da trajetória (km)",
    min: 0,
  },
];

const DAY_MS = 86400000;
const MAX_RANGE_DAYS = 93;
const dayNumber = (date) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
const dateFromDay = (day) => new Date(day * DAY_MS).toISOString().slice(0, 10);
const monthFromDate = (date) => date.slice(0, 7);

function DateRangeCalendar({ filters, setFilterValue }) {
  const [month, setMonth] = useState(() => monthFromDate(filters.start || new Date().toISOString().slice(0, 10)));
  const [endpoint, setEndpoint] = useState("start");
  const dragging = useRef(null);
  useEffect(() => {
    const finishDragging = () => { dragging.current = null; };
    window.addEventListener("pointerup", finishDragging);
    window.addEventListener("pointercancel", finishDragging);
    return () => {
      window.removeEventListener("pointerup", finishDragging);
      window.removeEventListener("pointercancel", finishDragging);
    };
  }, []);
  const currentStart = filters.start || filters.end || new Date().toISOString().slice(0, 10);
  const currentEnd = filters.end || currentStart;
  const [year, monthIndex] = month.split("-").map(Number);
  const monthDate = new Date(Date.UTC(year, monthIndex - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  const offset = (monthDate.getUTCDay() + 6) % 7;
  const startDay = dayNumber(currentStart);
  const endDay = dayNumber(currentEnd);
  const rangeLength = endDay - startDay + 1;
  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthDate);

  function moveEndpoint(which, date) {
    const candidate = dayNumber(date);
    if (!Number.isFinite(candidate)) return;
    if (which === "start") {
      const next = Math.max(endDay - (MAX_RANGE_DAYS - 1), Math.min(candidate, endDay));
      setFilterValue("start", dateFromDay(next));
    } else {
      const next = Math.min(startDay + (MAX_RANGE_DAYS - 1), Math.max(candidate, startDay));
      setFilterValue("end", dateFromDay(next));
    }
  }

  function moveMonth(amount) {
    setMonth(new Date(Date.UTC(year, monthIndex - 1 + amount, 1)).toISOString().slice(0, 7));
  }

  function handlePointerMove(event) {
    if (!dragging.current) return;
    const day = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest("[data-calendar-date]");
    if (day?.dataset.calendarDate) moveEndpoint(dragging.current, day.dataset.calendarDate);
  }

  const cells = Array.from({ length: offset + daysInMonth }, (_, index) => {
    if (index < offset) return <span className="date-calendar-empty" key={`empty-${index}`} aria-hidden="true" />;
    const day = index - offset + 1;
    const date = `${month}-${String(day).padStart(2, "0")}`;
    const value = dayNumber(date);
    const isStart = value === startDay;
    const isEnd = value === endDay;
    const selected = value >= startDay && value <= endDay;
    const className = [
      "date-calendar-day",
      selected && "is-selected",
      isStart && "is-start",
      isEnd && "is-end",
    ].filter(Boolean).join(" ");
    const label = `${day} de ${monthLabel}${isStart ? ", início" : ""}${isEnd ? ", fim" : ""}`;
    return (
      <button
        key={date}
        type="button"
        className={className}
        data-calendar-date={date}
        aria-label={label}
        aria-pressed={selected}
        onClick={() => {
          if (isStart || isEnd) {
            setEndpoint(isStart && isEnd ? endpoint : isStart ? "start" : "end");
            return;
          }
          moveEndpoint(endpoint, date);
        }}
        onPointerDown={(event) => {
          if (!isStart && !isEnd) return;
          event.preventDefault();
          dragging.current = isStart && isEnd ? endpoint : isStart ? "start" : "end";
          setEndpoint(dragging.current);
        }}
      >
        <span>{day}</span>
        {(isStart || isEnd) && <small>{isStart ? "Início" : "Fim"}</small>}
      </button>
    );
  });

  return (
    <div
      className="date-range-calendar"
      onPointerMove={handlePointerMove}
    >
      <div className="date-calendar-heading">
        <button type="button" className="icon-button" aria-label="Mês anterior" onClick={() => moveMonth(-1)}>
          <ArrowLeftIcon size={18} aria-hidden="true" />
        </button>
        <strong>{monthLabel}</strong>
        <button type="button" className="icon-button" aria-label="Próximo mês" onClick={() => moveMonth(1)}>
          <ArrowRightIcon size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="date-calendar-grid" role="group" aria-label={`Dias de ${monthLabel}`}>
        {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
          <span className="date-calendar-weekday" key={day}>{day}</span>
        ))}
        {cells}
      </div>
      <div className="date-range-summary">
        <div>
          <span>Período selecionado</span>
          <strong>{currentStart} — {currentEnd}</strong>
        </div>
        <span>{rangeLength} dias</span>
      </div>
      <div className="date-range-endpoints" role="group" aria-label="Escolher extremidade do período">
        <button
          type="button"
          className={endpoint === "start" ? "is-active" : ""}
          aria-pressed={endpoint === "start"}
          onClick={() => {
            setEndpoint("start");
            setMonth(monthFromDate(currentStart));
          }}
        >
          Mover início
        </button>
        <button
          type="button"
          className={endpoint === "end" ? "is-active" : ""}
          aria-pressed={endpoint === "end"}
          onClick={() => {
            setEndpoint("end");
            setMonth(monthFromDate(currentEnd));
          }}
        >
          Mover fim
        </button>
      </div>
      <p className="field-hint">Arraste para selecionar o período. Limite de 93 dias.</p>
    </div>
  );
}

function HorizonControl({ filters, setFilterValue }) {
  const altitude = Number(filters.altitude) || 0;
  const azimuthStart = filters.azimuthStart === "" ? 0 : Number(filters.azimuthStart);
  const azimuthEnd = filters.azimuthEnd === "" ? 360 : Number(filters.azimuthEnd);
  const azimuthPoint = (radians) => [
    150 + 112 * Math.sin(radians),
    142 - 32 * Math.cos(radians),
  ];
  const rangePoints = [];
  let span = (azimuthEnd - azimuthStart + 360) % 360;
  if (span === 0 && azimuthEnd === 360 && azimuthStart === 0) span = 360;
  for (let step = 0; step <= Math.max(1, Math.ceil(span / 8)); step++) {
    const radians = ((azimuthStart + (span * step) / Math.max(1, Math.ceil(span / 8))) * Math.PI) / 180;
    rangePoints.push(azimuthPoint(radians));
  }
  const sector = span > 0
    ? `M 150 142 L ${rangePoints.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ")} Z`
    : "";
  const altitudeY = 142 - (altitude / 90) * 102;

  return (
    <div className="horizon-control">
      <svg className="horizon-illustration" viewBox="0 0 300 190" role="img" aria-labelledby="horizon-title horizon-description">
        <title id="horizon-title">Horizonte tridimensional do sítio</title>
        <desc id="horizon-description">
          Altura mínima de {altitude} graus e azimute entre {azimuthStart} e {azimuthEnd} graus.
        </desc>
        <path className="horizon-dome" d="M 38 142 C 58 34, 242 34, 262 142" />
        <path className="horizon-grid" d="M 56 110 Q 150 140 244 110 M 70 82 Q 150 112 230 82 M 94 58 Q 150 78 206 58" />
        <ellipse className="horizon-ground" cx="150" cy="142" rx="112" ry="32" />
        <path className="horizon-ground-grid" d="M 38 142 Q 150 80 262 142 M 72 160 Q 150 120 228 160 M 150 110 V 174 M 94 118 Q 110 145 118 172 M 206 118 Q 190 145 182 172" />
        {sector && <path className="horizon-azimuth-sector" d={sector} />}
        <path className="horizon-altitude-line" d={`M 52 ${altitudeY.toFixed(1)} Q 150 ${(altitudeY + 13).toFixed(1)} 248 ${altitudeY.toFixed(1)}`} />
        <path className="horizon-altitude-ray" d={`M 150 142 L 150 ${(altitudeY - 5).toFixed(1)}`} />
        <circle className="horizon-observer" cx="150" cy="142" r="4" />
      </svg>
      <div className="horizon-sliders">
        {horizonFilters.map((field) => {
          const value = field.name === "azimuthStart"
            ? azimuthStart
            : field.name === "azimuthEnd"
              ? azimuthEnd
              : altitude;
          return (
            <label className="horizon-slider" key={field.name}>
              <span>{field.label} <strong>{value}°</strong></span>
              <input
                type="range"
                min={field.min}
                max={field.max}
                step={field.step}
                value={value}
                aria-label={`${field.label} em graus`}
                onChange={(event) => setFilterValue(field.name, event.target.value)}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}
function EventMapThumbnail({ id }) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <span className="event-map-thumbnail">
      {unavailable ? (
        <GlobeHemisphereWestIcon size={24} weight="duotone" aria-hidden="true" />
      ) : (
        <img
          src={`/api/events/${encodeURIComponent(id)}?map=thumbnail`}
          alt="Mapa da Terra com a trajetória prevista da sombra da ocultação"
          width={72}
          height={72}
          loading="lazy"
          decoding="async"
          onError={() => setUnavailable(true)}
        />
      )}
    </span>
  );
}
export function SitePage({ params, publicSite = false }) {
  const { id } = use(params);
  const app = useApp();
  const { user } = app;
  const loading = publicSite ? app.defaultSitesLoading : app.loading;
  const siteError = publicSite ? app.defaultSitesError : app.error;
  const site = (publicSite ? app.defaultSites : app.sites).find((s) => s.id === id);
  const [edit, setEdit] = useState(false);
  return (
    <Shell>
      <Link href={publicSite ? "/#default-sites" : "/"} className="back-link">
        <ArrowLeftIcon size={17} /> {publicSite ? "Sítios padrão" : "Meus sítios"}
      </Link>
      {loading ? (
        <div className="empty-state" role="status">
          <span className="loader" aria-hidden="true" />
          <h1>Carregando sítio…</h1>
        </div>
      ) : siteError ? (
        <div className="empty-state">
          <h1>Não foi possível carregar o sítio</h1>
          <p className="error" role="alert">{siteError}</p>
        </div>
      ) : !site ? (
        <div className="empty-state">
          <MapPinIcon size={35} weight="duotone" aria-hidden="true" />
          <h1>
            {publicSite || user ? "Sítio não encontrado" : "Acesse sua conta para continuar"}
          </h1>
          <p>
            {publicSite ? "Este sítio padrão não está disponível." : user
              ? "Este sítio não está disponível na sua conta."
              : "Seus sítios de observação são privados."}
          </p>
          <Link href={publicSite || user ? "/" : "/login"} className="button">
            {publicSite || user ? "Voltar aos sítios" : "Entrar"}
          </Link>
        </div>
      ) : (
        <>
          <div className="section-heading site-heading">
            <div>
              <span className="eyebrow">{publicSite ? "SÍTIO PADRÃO" : "SEU PONTO DE OBSERVAÇÃO"}</span>
              <h1>
                {site.name}
                <span className="accent">.</span>
              </h1>
              <p>
                <CrosshairIcon size={16} />
                {number(site.latitude, 5)}°, {number(site.longitude, 5)}°{" "}
                <span className="separator">/</span>
                <BroadcastIcon size={17} weight="duotone" />{" "}
                {number(site.radiusKm, 0)} km{" "}
                <span className="separator">/</span>
                <AngleIcon size={17} weight="duotone" /> Altitude ≥{" "}
                {number(site.minObservationAltitude)}°
              </p>
            </div>
            {!publicSite && (
              <button className="button secondary" onClick={() => setEdit(true)}>
                <PencilSimpleIcon size={17} /> Editar sítio
              </button>
            )}
          </div>
          <Predictions
            key={`${site.id}-${site.latitude}-${site.longitude}-${site.radiusKm}-${site.minObservationAltitude}`}
            site={site}
            publicSite={publicSite}
          />
          {edit && <SiteForm site={site} onClose={() => setEdit(false)} />}
        </>
      )}
    </Shell>
  );
}
function Predictions({ site, publicSite }) {
  const { observations } = useApp();
  const searchParams = useSearchParams();
  const [defaults] = useState(() => ({
    start: new Date().toISOString().slice(0, 10),
    altitude: String(site.minObservationAltitude),
    duration: "0",
    drop: "0",
    maxMagnitude: "",
    maxUncertaintyKm: "",
    night: true,
  }));
  const filters = readSiteFilters(
    new URLSearchParams(searchParams.toString()),
    defaults,
  );
  const objectFilterSummary = [
    filters.object && `Objeto: ${filters.object}`,
    filters.gaiaId && `Gaia: ${filters.gaiaId}`,
    filters.dynamicalClass.length && `${filters.dynamicalClass.length} classe(s)`,
    filters.dynamicalSubclass.length && `${filters.dynamicalSubclass.length} subclasse(s)`,
  ].filter(Boolean).join(" · ") || "Todos os objetos e classes";
  const horizonFilterSummary = [
    `Altura ≥ ${filters.altitude || site.minObservationAltitude}°`,
    `Az. ${filters.azimuthStart || 0}°–${filters.azimuthEnd || 360}°`,
    filters.night ? "Só à noite" : "Dia e noite",
  ].join(" · ");
  const signalFilterSummary = [
    `Duração ≥ ${filters.duration || 0} s`,
    `Queda ≥ ${filters.drop || 0} mag`,
    filters.maxMagnitude !== "" && `Estrela ≤ ${filters.maxMagnitude} G`,
    filters.maxBodyMagnitude !== "" && `Objeto ≤ ${filters.maxBodyMagnitude} mag`,
    filters.maxUncertaintyKm !== "" && `Incerteza ≤ ${filters.maxUncertaintyKm} km`,
  ].filter(Boolean).join(" · ");
  const editingUrl = useRef(false);
  function updateUrl(next, push = false) {
    const url = new URL(window.location.href);
    url.search = writeSiteFilters(url.searchParams, next, defaults).toString();
    if (url.href !== window.location.href) {
      if (push) window.history.pushState(null, "", url);
      else window.history.replaceState(null, "", url);
    }
  }
  function setFilters(update) {
    const next = update(
      readSiteFilters(new URLSearchParams(window.location.search), defaults),
    );
    updateUrl(next, !editingUrl.current);
    editingUrl.current = true;
  }
  function setFilterValue(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }
  function toggleDynamicalFilter(name, option, checked) {
    setFilters((current) => ({
      ...current,
      [name]: checked ? [...current[name], option] : current[name].filter((value) => value !== option),
    }));
  }
  function numericFields(fields) {
    return fields.map((field) => (
      <label key={field.name}>
        <span className="prediction-filter-label">
          {field.name === "drop" && <TrendDownIcon size={16} weight="duotone" aria-hidden="true" />}
          {field.name === "maxMagnitude" && <StarIcon size={16} weight="duotone" aria-hidden="true" />}
          {field.name === "maxBodyMagnitude" && <PlanetIcon size={16} weight="duotone" aria-hidden="true" />}
          {field.label}
        </span>
        <input
          type="number"
          min={field.min}
          max={field.max}
          step="any"
          required={field.required}
          placeholder={field.required ? undefined : "Sem limite"}
          value={filters[field.name]}
          onChange={(event) => setFilterValue(field.name, event.target.value)}
        />
      </label>
    ));
  }
  const [events, setEvents] = useState([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  const [missing, setMissing] = useState(0),
    [queried, setQueried] = useState(false),
    [page, setPage] = useState(1);
  const controller = useRef(null);
  async function search(e) {
    e?.preventDefault();
    const currentFilters = readSiteFilters(
      new URLSearchParams(window.location.search),
      defaults,
    );
    updateUrl(currentFilters);
    editingUrl.current = false;
    controller.current?.abort();
    const requestController = new AbortController();
    controller.current = requestController;
    setBusy(true);
    setError("");
    setEvents([]);
    setMissing(0);
    setQueried(false);
    setPage(1);
    const query = predictionSearchParams(site, currentFilters);
    try {
      const response = await fetch(`/api/predictions?${query}`, {
        signal: requestController.signal,
      });
      const data = await response.json();
      if (requestController.signal.aborted) return;
      if (!response.ok) throw new Error(data.error);
      setEvents(data.events);
      setMissing(data.missingCoordinates);
      setQueried(true);
    } catch (e) {
      if (!requestController.signal.aborted)
        setError(e instanceof Error ? e.message : "Falha ao buscar predições.");
    } finally {
      if (!requestController.signal.aborted) setBusy(false);
    }
  }
  useEffect(() => {
    search();
    const restore = () => {
      void search();
    };
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      controller.current?.abort();
    };
  }, []); // Form edits update the URL; Apply and history navigation run the search.
  return (
    <>
      <section className="filter-panel site-filter-panel">
        <div className="filter-title">
          <FunnelSimpleIcon weight="duotone" size={21} />
          <h2>Filtros de predições</h2>
          <span>Ajuste os campos e aplique os filtros</span>
        </div>
        <form onSubmit={search} className="prediction-filters">
          <div className="prediction-filter-groups">
            <section className="prediction-filter-section prediction-filter-period">
              <div className="prediction-filter-section-heading">
                <span className="prediction-filter-section-title">
                  <CalendarBlankIcon size={19} weight="duotone" aria-hidden="true" />
                  <span><strong>Período em UTC</strong></span>
                </span>
              </div>
              <div className="prediction-filter-content">
                <DateRangeCalendar filters={filters} setFilterValue={setFilterValue} />
              </div>
            </section>
            <section className="prediction-filter-section prediction-filter-object">
              <div className="prediction-filter-section-heading">
                <span className="prediction-filter-section-title">
                  <GlobeHemisphereWestIcon size={19} weight="duotone" aria-hidden="true" />
                  <span><strong>Objeto e estrela</strong><small>{objectFilterSummary}</small></span>
                </span>
              </div>
              <div className="prediction-filter-content">
                <div className="prediction-filter-fields">
                  {targetFilters.map((field) => (
                    <label key={field.name}>
                      {field.label}
                      <input
                        type="text"
                        inputMode={field.inputMode}
                        pattern={field.pattern}
                        placeholder={field.placeholder}
                        value={filters[field.name]}
                        onChange={(event) => setFilterValue(field.name, event.target.value)}
                      />
                    </label>
                  ))}
                  <DynamicalDropdown
                    name="dynamicalClass"
                    label="Classe dinâmica"
                    placeholder="Todas as classes"
                    selected={filters.dynamicalClass}
                    onChange={(option, checked) => toggleDynamicalFilter("dynamicalClass", option, checked)}
                  />
                  <DynamicalDropdown
                    name="dynamicalSubclass"
                    label="Subclasse dinâmica"
                    placeholder="Todas as subclasses"
                    selected={filters.dynamicalSubclass}
                    onChange={(option, checked) => toggleDynamicalFilter("dynamicalSubclass", option, checked)}
                  />
                </div>
              </div>
            </section>
            <section className="prediction-filter-section prediction-filter-horizon">
              <div className="prediction-filter-section-heading">
                <span className="prediction-filter-section-title">
                  <AngleIcon size={19} weight="duotone" aria-hidden="true" />
                  <span><strong>Horizonte do sítio</strong><small>{horizonFilterSummary}</small></span>
                </span>
              </div>
              <div className="prediction-filter-content">
                <div className="prediction-filter-fields horizon-filter-fields">
                  <HorizonControl filters={filters} setFilterValue={setFilterValue} />
                  <label className="checkbox-label prediction-night-filter">
                    <input
                      type="checkbox"
                      checked={filters.night}
                      onChange={(event) => setFilterValue("night", event.target.checked)}
                    />
                    Apenas eventos noturnos
                  </label>
                </div>
                <p className="field-hint">Azimute a partir do norte, no sentido horário. Use início maior que o fim para cruzar o norte.</p>
              </div>
            </section>
            <section className="prediction-filter-section prediction-filter-signal">
              <div className="prediction-filter-section-heading">
                <span className="prediction-filter-section-title">
                  <TrendDownIcon size={19} weight="duotone" aria-hidden="true" />
                  <span><strong>Duração, brilho e incerteza</strong><small>{signalFilterSummary}</small></span>
                </span>
              </div>
              <div className="prediction-filter-content">
                <div className="prediction-filter-fields">
                  {numericFields(signalFilters)}
                </div>
              </div>
            </section>
          </div>
          <div className="prediction-filter-actions">
            <button className="button" disabled={busy}>
              <FunnelSimpleIcon size={18} />
              {busy ? "Buscando…" : "Aplicar filtros"}
            </button>
          </div>
        </form>
      </section>
      <div className="section-heading">
        <div>
          <h2>
            Predições para seu horizonte{" "}
            <span className="count">{busy ? "-" : events.length}</span>
          </h2>
          <p>Horários em UTC · ordem cronológica · fonte: LIneA</p>
        </div>
        <span className="pill">
          <span className="online-dot" /> DADOS REAIS
        </span>
      </div>
      <ShadowLegend />
      {error && (
        <div className="notice error" role="alert">
          <p>{error}</p>
          <button className="button secondary" onClick={() => search()}>
            Tentar novamente
          </button>
        </div>
      )}
      {busy ? (
        <div className="empty-state">
          <span className="loader" />
          <h3>Consultando o céu para este sítio…</h3>
          <p>
            Buscando e verificando as faixas de sombra e a altitude das
            estrelas.
          </p>
        </div>
      ) : !error && !events.length ? (
        <div className="empty-state">
          <BinocularsIcon size={36} weight="duotone" />
          <h3>
            {queried
              ? "Nenhuma predição nestas condições"
              : "Prepare sua busca"}
          </h3>
          <p>
            Amplie o período ou ajuste os filtros de predição.
          </p>
        </div>
      ) : (
        events.length > 0 && (
          <div className="event-list">
            {events.slice((page - 1) * 20, page * 20).map((event) => (
              <Link
                className="event-row"
                aria-describedby={`event-quality-${eventId(event)}`}
                key={eventId(event)}
                href={`/events/${encodeURIComponent(eventId(event))}?${publicSite ? "defaultSite" : "site"}=${encodeURIComponent(site.id)}`}
              >
                <div className="event-row-identity">
                  <ShadowDot
                    id={eventId(event)}
                    latitude={site.latitude}
                    longitude={site.longitude}
                  />
                  <EventMapThumbnail id={eventId(event)} />
                  <div className="event-name">
                    <span className="eyebrow">OCULTAÇÃO ESTELAR</span>
                    <h3>{event.name || event.principal_designation}</h3>
                    {observations
                      .filter(
                        (o) =>
                          o.eventId === eventId(event) &&
                          o.siteId === site.id &&
                          (o.siteSource === "default") === publicSite,
                      )
                      .map((o) => (
                        <span
                          key={o.id}
                          className={`observation-tag tag-${o.tag}`}
                        >ll
                          {tagLabels[o.tag]}
                        </span>
                      ))}
                    <EventPastBadge dateTime={event.date_time} />
                    <span>
                      <CalendarBlankIcon size={14} weight="duotone" />
                      {utcDate(event.date_time)} · {new Date(event.date_time).toISOString().slice(11, 16)} UTC
                    </span>
                  </div>
                </div>
                <div className="event-metric">
                  <span>Duração</span>
                  <strong>
                    <ClockIcon size={16} weight="duotone" />
                    {number(event.event_duration)} s
                    <EventDurationQuality event={event} tooltipId={`event-quality-${eventId(event)}`} />
                  </strong>
                </div>
                <div className="event-metric">
                  <span>Mag drop</span>
                  <strong>
                    <TrendDownIcon size={16} weight="duotone" aria-hidden="true" />
                    {number(event.magnitude_drop, 2)} mag
                  </strong>
                </div>
                <div className="event-metric">
                  <span>Alt. / Az.</span>
                  <strong>
                    <AngleIcon size={16} weight="duotone" aria-hidden="true" />
                    {number(event.observationAltitude)}° / {number(event.observationAzimuth)}°
                  </strong>
                </div>
                <div className="event-metric">
                  <span>Mag estrela (G)</span>
                  <strong><StarIcon size={16} weight="duotone" aria-hidden="true" />{number(event.g_star, 2)} mag</strong>
                </div>
                <div className="event-metric">
                  <span>Mag objeto</span>
                  <strong><PlanetIcon size={16} weight="duotone" aria-hidden="true" />{number(event.apparent_magnitude, 2)} mag</strong>
                </div>
                <ArrowRightIcon className="event-arrow" size={21} />
              </Link>
            ))}
          </div>
        )
      )}
      {missing > 0 && (
        <p className="field-hint">
          {missing} evento(s) sem coordenadas estelares válidas foram excluídos,
          pois não foi possível verificar sua altitude.
        </p>
      )}
      {events.length > 20 && (
        <div className="pagination">
          <button
            className="button secondary"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </button>
          <span>
            {page} de {Math.ceil(events.length / 20)}
          </span>
          <button
            className="button secondary"
            disabled={page * 20 >= events.length}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </button>
        </div>
      )}
    </>
  );
}

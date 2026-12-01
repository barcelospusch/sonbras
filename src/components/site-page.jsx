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
  ShootingStarIcon,
  CrosshairIcon,
  FunnelSimpleIcon,
  GlobeHemisphereWestIcon,
  MapPinIcon,
  PencilSimpleIcon,
  BroadcastIcon,
  BinocularsIcon,
  TrendDownIcon,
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
  { name: "altitude", label: "Altura mínima (°)", min: 0, max: 90, required: true },
  { name: "azimuthStart", label: "Azimute inicial (°)", min: 0, max: 360 },
  { name: "azimuthEnd", label: "Azimute final (°)", min: 0, max: 360 },
];
const signalFilters = [
  { name: "duration", label: "Duração mínima (s)", min: 0, required: true },
  { name: "drop", label: "Queda mínima de magnitude", min: 0, required: true },
  { name: "maxMagnitude", label: "Magnitude máxima da estrela (G)" },
  { name: "maxBodyMagnitude", label: "Magnitude máxima do corpo" },
  { name: "maxStarMagnitudePerSecond", label: "Magnitude G / duração (máx.)" },
  {
    name: "maxUncertaintyKm",
    label: "Incerteza máxima da trajetória (km)",
    min: 0,
  },
];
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
        <div className="empty-state">
          <span className="loader" />
          Carregando sítios
        </div>
      ) : siteError ? (
        <p className="error" role="alert">
          {siteError}
        </p>
      ) : !site ? (
        <div className="empty-state">
          <MapPinIcon size={35} weight="duotone" />
          <h2>
            {publicSite || user ? "Sítio não encontrado" : "Acesse sua conta para continuar"}
          </h2>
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
        {field.label}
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
      <section className="filter-panel">
        <div className="filter-title">
          <FunnelSimpleIcon weight="duotone" size={21} />
          <h2>Filtros de predições</h2>
        </div>
        <form onSubmit={search} className="prediction-filters">
          <div className="prediction-filter-groups">
            <fieldset>
              <legend>Período em UTC</legend>
              <div className="prediction-filter-fields">
                {[
                  { name: "start", label: "Data inicial" },
                  { name: "end", label: "Data final" },
                ].map((field) => (
                  <label key={field.name}>
                    {field.label}
                    <input
                      type="date"
                      required
                      min={field.name === "end" ? filters.start : undefined}
                      value={filters[field.name]}
                      onChange={(event) => setFilterValue(field.name, event.target.value)}
                    />
                  </label>
                ))}
              </div>
              <p className="field-hint">Até 93 dias, incluindo a data final.</p>
            </fieldset>
            <fieldset>
              <legend>Objeto e estrela</legend>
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
            </fieldset>
            <fieldset>
              <legend>Horizonte do sítio</legend>
              <div className="prediction-filter-fields">
                {numericFields(horizonFilters)}
                <label className="checkbox-label prediction-night-filter">
                  <input
                    type="checkbox"
                    checked={filters.night}
                    onChange={(event) => setFilterValue("night", event.target.checked)}
                  />
                  Apenas eventos noturnos
                </label>
              </div>
              <p className="field-hint">
                O azimute parte do norte e aumenta no sentido horário. Para cruzar o norte,
                use um início maior que o fim (350° a 20°, por exemplo).
              </p>
            </fieldset>
            <fieldset>
              <legend>Duração, brilho e incerteza</legend>
              <div className="prediction-filter-fields">
                {numericFields(signalFilters)}
              </div>
              <p className="field-hint">
                A relação usa a magnitude Gaia G dividida pela duração em segundos.
              </p>
            </fieldset>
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
                        >
                          {tagLabels[o.tag]}
                        </span>
                      ))}
                    <EventPastBadge dateTime={event.date_time} />
                    <span>
                      <CalendarBlankIcon size={14} weight="duotone" />
                      {utcDate(event.date_time)} UTC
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
                    {number(event.magnitude_drop, 2)} mag</strong>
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
                  <strong>{number(event.g_star, 2)} mag</strong>
                </div>
                <div className="event-metric">
                  <span>Mag objeto</span>
                  <strong>{number(event.apparent_magnitude, 2)} mag</strong>
                </div>
                <div className="event-metric">
                  <span>Mag G / duração</span>
                  <strong>
                    <ShootingStarIcon size={16} weight="duotone" aria-hidden="true" />
                    {Number.isFinite(event.starMagnitudePerSecond)
                      ? `${number(event.starMagnitudePerSecond, 3)} mag/s`
                      : "—"}
                  </strong>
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

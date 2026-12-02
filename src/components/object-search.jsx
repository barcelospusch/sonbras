"use client";

import {
  ArrowRightIcon,
  MagnifyingGlassIcon,
  PlanetIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Shell } from "@/components/shell";
import { number } from "@/lib/format";

const objectDetails = [
  ["Número", (object) => object.number],
  ["Designação provisória", (object) => object.provisional_designation],
  ["Classe dinâmica", (object) => object.base_dynclass || object.dynclass],
  ["Diâmetro", (object) => object.diameter == null ? null : `${number(Number(object.diameter), 3)} km`],
  ["Albedo", (object) => object.albedo == null ? null : number(Number(object.albedo), 4)],
  ["Densidade", (object) => object.density == null ? null : `${number(Number(object.density), 3)} g/cm³`],
  ["Magnitude absoluta (H)", (object) => object.h],
  ["Parâmetro de inclinação (G)", (object) => object.g],
  ["Semieixo maior", (object) => object.semimajor_axis == null ? null : `${number(Number(object.semimajor_axis), 6)} au`],
  ["Excentricidade", (object) => object.eccentricity],
  ["Inclinação orbital", (object) => object.inclination == null ? null : `${number(Number(object.inclination), 4)}°`],
];

function detailValue(value) {
  if (value == null || value === "") return "—";
  if (typeof value === "number") return number(value, 6);
  return String(value);
}

function ObjectCard({ object }) {
  const details = objectDetails
    .map(([label, getValue]) => [label, getValue(object)])
    .filter(([, value]) => value != null && value !== "");

  return (
    <article className="object-result-card">
      <header className="object-result-heading">
        <span className="object-result-icon">
          <PlanetIcon size={23} weight="duotone" aria-hidden="true" />
        </span>
        <div>
          <h2>{object.name || object.provisional_designation || "Objeto sem nome"}</h2>
          {object.provisional_designation && object.provisional_designation !== object.name && (
            <p>{object.provisional_designation}</p>
          )}
        </div>
      </header>
      <div className="object-spkid" aria-label={`SPK-ID ${object.spkId || "indisponível"}`}>
        <span>SPK-ID <small>JPL</small></span>
        <strong>{object.spkId || "Indisponível"}</strong>
      </div>
      {object.spkError && (
        <p className="object-spkid-warning" role="status">
          <WarningIcon size={17} aria-hidden="true" /> {object.spkError}
        </p>
      )}
      {details.length > 0 && (
        <dl className="object-detail-grid">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{detailValue(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      <a
        className="object-source-link"
        href={`https://solarsystem.linea.org.br/api/asteroids/${encodeURIComponent(object.id)}/`}
        target="_blank"
        rel="noreferrer"
      >
        Dados no LIneA
        <ArrowRightIcon size={16} aria-hidden="true" />
      </a>
    </article>
  );
}

export function ObjectSearch({ initialSearch = "" }) {
  const [query, setQuery] = useState(initialSearch);
  const [objects, setObjects] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(null);

  const searchObject = useCallback(async (value, updateUrl = false) => {
    if (!value) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("search", value);
      if (url.href !== window.location.href) {
        window.history.pushState(null, "", url);
      }
    }
    setBusy(true);
    setError("");
    setObjects([]);
    try {
      const response = await fetch(`/api/objects?q=${encodeURIComponent(value)}`, {
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setObjects(data.objects);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : "Não foi possível buscar o objeto.");
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (initialSearch.trim()) {
      const value = initialSearch.trim();
      setQuery(value);
      void searchObject(value);
    }

    function restoreSearch() {
      const value = new URLSearchParams(window.location.search).get("search")?.trim() ?? "";
      setQuery(value);
      if (value) {
        void searchObject(value);
      } else {
        request.current?.abort();
        setObjects([]);
        setError("");
        setBusy(false);
      }
    }

    window.addEventListener("popstate", restoreSearch);
    return () => {
      window.removeEventListener("popstate", restoreSearch);
      request.current?.abort();
    };
  }, [initialSearch, searchObject]);

  function search(event) {
    event.preventDefault();
    void searchObject(query.trim(), true);
  }

  return (
    <Shell>
      <header className="page-heading object-page-heading">
        <span className="eyebrow">CATÁLOGO DE CORPOS MENORES</span>
        <h1>Buscar objeto<span className="accent">.</span></h1>
        <p>Consulte dados orbitais e físicos do LIneA e encontre o SPK-ID oficial do JPL.</p>
      </header>
      <section className="object-search-panel" aria-labelledby="object-search-title">
        <h2 id="object-search-title">Nome ou designação</h2>
        <form className="object-search-form" onSubmit={search}>
          <label className="object-search-input">
            <MagnifyingGlassIcon size={20} aria-hidden="true" />
            <input
              type="search"
              aria-label="Nome, número ou designação provisória do objeto"
              maxLength={100}
              placeholder="Ex.: Ceres, 1997 CU26 ou 10199"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              required
            />
          </label>
          <button className="button" type="submit" disabled={busy || !query.trim()}>
            <MagnifyingGlassIcon size={18} aria-hidden="true" />
            {busy ? "Buscando…" : "Buscar objeto"}
          </button>
        </form>
        <p className="field-hint">A busca usa o catálogo de asteroides do LIneA. O SPK-ID é consultado no JPL.</p>
      </section>
      {error && <p className="notice error object-search-error" role="alert">{error}</p>}
      {busy && (
        <div className="empty-state object-search-state" role="status">
          <span className="loader" />
          <h2>Consultando os catálogos…</h2>
        </div>
      )}
      {!busy && !error && !objects.length && (
        <div className="empty-state object-search-state">
          <span className="empty-orbit"><PlanetIcon size={28} weight="duotone" aria-hidden="true" /></span>
          <h2>Encontre os dados de um objeto</h2>
          <p>Pesquise pelo nome, número ou designação provisória, como “1997 CU26”.</p>
        </div>
      )}
      {objects.length > 0 && (
        <section className="object-results" aria-live="polite" aria-label="Resultados da busca">
          {objects.map((object) => (
            <ObjectCard key={object.id} object={object} />
          ))}
        </section>
      )}
    </Shell>
  );
}

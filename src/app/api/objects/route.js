import { Asteroid } from "@occjs/occjs";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function isProvisionalDesignation(value) {
  return /^\d{4}\s*[A-Z]{1,2}\d*$/i.test(value);
}

async function lookupSpkId(asteroid, signal) {
  const identifier = asteroid.number != null
    ? String(asteroid.number)
    : asteroid.provisional_designation || asteroid.name;
  const url = new URL("https://ssd-api.jpl.nasa.gov/sbdb.api");
  url.searchParams.set("sstr", identifier);
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(`JPL SBDB returned HTTP ${response.status}`);
  }
  const data = await response.json();
  if (typeof data.object?.spkid !== "string" && typeof data.object?.spkid !== "number") {
    throw new Error("JPL SBDB did not return an SPK-ID");
  }
  return String(data.object.spkid);
}

export async function GET(request) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!query || query.length > 100) {
    return NextResponse.json(
      { error: "Informe um nome ou designação com até 100 caracteres." },
      { status: 400 },
    );
  }
  if (/^\d+$/.test(query) && (!Number.isSafeInteger(Number(query)) || Number(query) < 1)) {
    return NextResponse.json(
      { error: "Informe um número de objeto válido." },
      { status: 400 },
    );
  }

  const signal = AbortSignal.any([
    request.signal,
    AbortSignal.timeout(20000),
  ]);
  try {
    const asteroidApi = new Asteroid();
    const results = /^\d+$/.test(query)
      ? await asteroidApi.byNumber(Number(query), { limit: 10, signal })
      : isProvisionalDesignation(query)
        ? await asteroidApi.byProvisionalDesignation(query, { limit: 10, signal })
        : await asteroidApi.byName(query, { limit: 10, signal });
    const asteroids = (Array.isArray(results) ? results : [results]).filter(Boolean);
    if (!asteroids.length) {
      return NextResponse.json(
        { error: "Nenhum objeto encontrado no catálogo do LIneA." },
        { status: 404 },
      );
    }

    const objects = await Promise.all(
      asteroids.map(async (asteroid) => {
        try {
          return {
            ...asteroid,
            spkId: await lookupSpkId(asteroid, signal),
            spkError: "",
          };
        } catch (error) {
          if (signal.aborted) throw error;
          console.error("Could not retrieve asteroid SPK-ID:", error);
          return {
            ...asteroid,
            spkId: null,
            spkError: "Não foi possível consultar o SPK-ID no JPL. Tente novamente.",
          };
        }
      }),
    );
    return NextResponse.json({ objects });
  } catch (error) {
    if (request.signal.aborted) {
      return new Response(null, { status: 499 });
    }
    console.error("Asteroid lookup failed:", error);
    const status = error instanceof Error && error.name === "TimeoutError" ? 504 : 502;
    return NextResponse.json(
      {
        error: status === 504
          ? "A consulta demorou para responder. Tente novamente."
          : "Não foi possível consultar o catálogo de objetos. Tente novamente.",
      },
      { status },
    );
  }
}

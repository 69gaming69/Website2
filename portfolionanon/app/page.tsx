"use client";

import React, { useMemo, useState } from "react";

type GeoapifySuggestion = {
  place_id?: string;
  name?: string;
  formatted?: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lon?: number;
};

const DEFAULT_BASE_URL = "https://api.geoapify.com";

export default function Page() {
  // Note: This is a simple frontend UI for Geoapify Geocoding search.
  // It expects an API key entered in the UI (client-side).
  const [apiKey, setApiKey] = useState("");
  const [query, setQuery] = useState("");
  const [countryBias, setCountryBias] = useState<string>("");
  const [result, setResult] = useState<GeoapifySuggestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasApiKey = useMemo(() => apiKey.trim().length > 0, [apiKey]);

  async function onSearch() {
    setError(null);
    setResult(null);

    const q = query.trim();
    if (!q) {
      setError("Enter a place name to search (e.g., 'New York', '1600 Pennsylvania Ave').");
      return;
    }
    if (!hasApiKey) {
      setError("Add your Geoapify API key.");
      return;
    }

    setLoading(true);
    try {
      // Geoapify Geocoding API:
      // https://www.geoapify.com/geocoding-api
      // Example endpoint:
      // GET /v1/geocode/search?text=...&apiKey=...
      const url = new URL(`${DEFAULT_BASE_URL}/v1/geocode/search`);
      url.searchParams.set("text", q);
      url.searchParams.set("limit", "8");

      // Optional: country bias (2-letter ISO, e.g. US, GB, FR)
      if (countryBias.trim()) {
        url.searchParams.set("countrycode", countryBias.trim());
      }

      url.searchParams.set("apiKey", apiKey.trim());

      const res = await fetch(url.toString(), {
        method: "GET",
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Geoapify request failed (${res.status}). ${text}`.trim());
      }

      const data = await res.json();

      // Geoapify geocode search returns results in `features`.
      const features = Array.isArray(data?.features) ? data.features : [];

      const normalized: GeoapifySuggestion[] = features.map((f: unknown) => {
        const anyF = f as unknown as { properties?: Record<string, unknown>; geometry?: { coordinates?: unknown } };
        const p = anyF?.properties ?? {};
        const c = (anyF?.geometry?.coordinates ?? []) as unknown;
        // coordinates: [lon, lat]
        const coordsArr = Array.isArray(c) ? c : [];
        const lon = typeof coordsArr[0] === "number" ? (coordsArr[0] as number) : undefined;
        const lat = typeof coordsArr[1] === "number" ? (coordsArr[1] as number) : undefined;

        return {
          place_id: p?.place_id,
          name: p?.name,
          formatted: p?.formatted,
          city: p?.city,
          state: p?.state,
          country: p?.country,
          lat,
          lon,
        };
      });

      setResult(normalized);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold">Geoapify (simple frontend UI)</h1>
        <p className="mt-2 text-sm opacity-80">
          Searches locations using Geoapify Geocoding API and shows the top results.
          No interactive map—just a simple UI.
        </p>

        <section className="mt-6 rounded-xl border border-black/10 bg-white/50 p-4 shadow-sm dark:bg-black/10">
          <label className="block text-sm font-medium" htmlFor="apiKey">
            Geoapify API key
          </label>
          <input
            id="apiKey"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste your Geoapify API key"
            className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/20 dark:bg-black/20"
          />

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium" htmlFor="query">
                Search text
              </label>
              <input
                id="query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. New York, Eiffel Tower, 221B Baker Street"
                className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/20 dark:bg-black/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium" htmlFor="countryBias">
                Country bias (optional)
              </label>
              <input
                id="countryBias"
                value={countryBias}
                onChange={(e) => setCountryBias(e.target.value.toUpperCase())}
                placeholder="e.g. US, GB, FR"
                className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/20 dark:bg-black/20"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={onSearch}
              disabled={loading}
              className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Searching..." : "Search"}
            </button>
            <button
              onClick={() => {
                setQuery("");
                setResult(null);
                setError(null);
                setLoading(false);
              }}
              disabled={loading}
              className="rounded-lg border border-black/10 bg-transparent px-4 py-2 text-sm font-medium disabled:opacity-60"
            >
              Clear
            </button>
          </div>

          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        </section>

        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Results</h2>
            <div className="text-xs opacity-70">Top matches from Geoapify</div>
          </div>

          {!loading && result && result.length === 0 && (
            <p className="mt-3 text-sm opacity-80">No results found.</p>
          )}

          {loading && (
            <p className="mt-3 text-sm opacity-80">Loading…</p>
          )}

          {result && result.length > 0 && (
            <ul className="mt-3 space-y-2">
              {result.map((r, idx) => {
                const label = r.formatted || r.name || `Result ${idx + 1}`;
                const coords =
                  typeof r.lat === "number" && typeof r.lon === "number"
                    ? `${r.lat.toFixed(6)}, ${r.lon.toFixed(6)}`
                    : "-";

                return (
                  <li
                    key={r.place_id ?? `${r.name ?? "r"}-${idx}`}
                    className="rounded-lg border border-black/10 bg-white/60 p-3 dark:bg-black/10"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold">{label}</div>
                        <div className="mt-1 text-xs opacity-80">
                          {r.city || r.state || r.country ? (
                            <>
                              {[r.city, r.state, r.country].filter(Boolean).join(", ")}
                            </>
                          ) : (
                            "(no address details)"
                          )}
                        </div>
                      </div>
                      <div className="text-right text-xs opacity-80">
                        <div className="font-medium">Coords</div>
                        <div className="mt-1">{coords}</div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="mt-8 text-xs opacity-70">
          <div className="font-semibold">Geoapify endpoint used</div>
          <div className="mt-1 break-words">
            GET https://api.geoapify.com/v1/geocode/search?text=%7Bquery%7D&limit=8&apiKey=%7Bkey%7D

            {countryBias.trim() ? "&countrycode=" + countryBias.trim() : ""}
          </div>
        </section>
      </div>
    </main>
  );
}


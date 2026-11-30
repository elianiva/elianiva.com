import { apiOver, livePages, renderLiveIslands } from "./edge";

/**
 * The site Worker. `/api/*` goes to the Api Worker through the `API` service
 * binding. The pages with music islands are rendered again with current data
 * (`./edge.ts`); everything else is a prerendered static asset.
 *
 * A render costs about 10 ms of CPU, the whole Free plan budget, so each
 * rendered page is kept in this data center's cache for `FRESH_SECONDS`:
 * most requests are a cache read and use almost no CPU.
 */
type Fetcher = { fetch: (request: Request) => Promise<Response> };
type Ctx = { waitUntil: (promise: Promise<unknown>) => void };

/** Matches the Api Worker's 2-minute freshness for recent tracks, at half of it. */
const FRESH_SECONDS = 60;
// `s-maxage` is what the edge cache keeps a page for; browsers revalidate every time.
const CACHE_CONTROL = `public, max-age=0, s-maxage=${FRESH_SECONDS}`;

export default {
  async fetch(
    request: Request,
    env: { API: Fetcher; ASSETS: Fetcher },
    ctx: Ctx,
  ): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return env.API.fetch(request);
    if (request.method !== "GET" || !livePages.has(url.pathname)) return env.ASSETS.fetch(request);

    // One entry per page: query strings and request headers do not change the render.
    const key = new Request(`${url.origin}${url.pathname}`);
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    const hit = await cache?.match(key);
    if (hit) {
      // The cache applies the zone's Browser Cache TTL (4 hours) to `max-age`; keep browsers revalidating.
      const response = new Response(hit.body, hit);
      response.headers.set("cache-control", CACHE_CONTROL);
      return response;
    }

    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 200) return asset;
    try {
      const html = await renderLiveIslands(await asset.text(), apiOver(env.API, url.origin));
      const headers = new Headers(asset.headers);
      // The body changed, so the asset's validators no longer describe it.
      headers.delete("etag");
      headers.delete("content-length");
      headers.set("cache-control", CACHE_CONTROL);
      const response = new Response(html, { status: 200, headers });
      if (cache) ctx.waitUntil(cache.put(key, response.clone()));
      return response;
    } catch (error) {
      console.error("live islands failed", error);
      return env.ASSETS.fetch(request);
    }
  },
};

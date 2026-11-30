import type { Renderer } from "@effect/ui";
import { Html, HtmlServer } from "@effect/ui/html";
import { Effect, Layer, Schema } from "effect";
import { wrap } from "./island/define";
import { JsonApi, JsonApiError } from "./queries/JsonApi";

/**
 * The prerendered pages ship the music islands with data from the last deploy.
 * The site Worker renders those islands again on each request with the current
 * data, and writes the query results into the page's state, so the browser
 * shows real data in the HTML and does not fetch it again when it hydrates.
 */
type Live = { root: unknown; decodeProps: (json: unknown) => unknown };

/**
 * The live islands' roots, built on the first request rather than at startup.
 * `@effect/ui` declares no side effects, so a bundle may run a component's
 * module before `Query` registers itself, and a component with queries then
 * throws while the Worker starts. By the first request every module has run.
 * The roots are built from the components, not from `app/islands/*.ts`, which
 * import their components lazily.
 */
let live: Promise<Record<string, Live>> | undefined;
const liveIslands = () =>
  (live ??= Promise.all([import("./ui/listening-cell"), import("./ui/music-body")]).then(
    ([{ ListeningCell }, { MusicBody, ScrobbleCount }]) => {
      const noProps = Schema.Struct({});
      return Object.fromEntries(
        Object.entries({ ListeningCell, MusicBody, ScrobbleCount }).map(([name, component]) => [
          name,
          { root: wrap(component, noProps), decodeProps: Schema.decodeUnknownSync(noProps) },
        ]),
      );
    },
  ));

/** The pages that hold a live island. */
export const livePages = new Set(["/", "/music"]);

/** How long a request waits for the data before it serves the deploy-time copy. */
const BUDGET = "1500 millis";

const STATE = /(<script type="application\/json" id="state">)([\s\S]*?)(<\/script>)/;
const ISLAND = /<div data-island="(\w+)"[^>]*?data-island-props="([^"]*)"[^>]*><!--\[([^>]*)-->/g;

const unescapeAttr = (text: string) =>
  text.replace(/&(?:quot|#34);/g, '"').replace(/&(?:amp|#38);/g, "&");

const unescapePath = (path: string) =>
  path.replace(/%u([0-9A-F]{4})|%([0-9A-F]{2})/g, (_, wide: string, narrow: string) =>
    String.fromCharCode(Number.parseInt(wide ?? narrow, 16)),
  );

type QueryEntries = Array<[string, ...unknown[]]>;

const under = (path: string) => (key: string) => key === path || key.startsWith(`${path}/`);

/** The root every live island of a page renders under, in one render. */
const BATCH = "/Edge[edge]";

type Found = {
  readonly from: string;
  readonly key: string;
  readonly start: number;
  readonly end: number;
  readonly root: unknown;
  readonly props: unknown;
};

/**
 * A root whose children are the page's live islands, placed as the page places
 * them. One render shares one runtime and one query cache: each render has a
 * fixed cost, and islands reading the same query read it once.
 */
const batches = new Map<string, Root>();
type Root = Parameters<typeof HtmlServer.renderToHtml>[0];
const batchFor = (signature: string, found: ReadonlyArray<Found>): Root => {
  let batch = batches.get(signature);
  if (!batch) {
    type Place = (h: unknown, options: { key: string; props: unknown }) => never;
    batch = Html.component({
      name: "Edge",
      props: Schema.Struct({}),
      model: Schema.Struct({}),
      message: Schema.Never,
    }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        h.div.children(found.map(({ root, key, props }) => (root as Place)(h, { key, props }))),
    }) as unknown as Root;
    batches.set(signature, batch);
  }
  return batch;
};

/** Moves a path the batch rendered, `/Edge[edge]/Island[k]/…`, to the root the browser hydrates, `/Island[k]/…`. */
const unbatch = (path: string) =>
  path.startsWith(`${BATCH}/`) ? path.slice(BATCH.length) : undefined;

/**
 * Renders the live islands of `html` with `api` and returns the page. When the
 * render fails, the page keeps its prerendered copy.
 */
export const renderLiveIslands = (html: string, api: JsonApi["Service"]): Promise<string> =>
  Effect.runPromise(
    Effect.gen(function* () {
      const stateMatch = STATE.exec(html);
      if (!stateMatch) return html;
      const state = JSON.parse(stateMatch[2]!) as Record<string, any>;

      const LIVE = yield* Effect.promise(liveIslands);
      const found: Found[] = [];
      let signature = "";
      for (const match of html.matchAll(ISLAND)) {
        const [open, name, propsAttr, markerPath] = match as unknown as string[];
        const definition = LIVE[name!];
        if (!definition) continue;
        const from = unescapePath(markerPath!);
        const segment = from.slice(from.lastIndexOf("/") + 1);
        const close = `<!--]${markerPath}-->`;
        const start = match.index! + open!.length - `<!--[${markerPath}-->`.length;
        const end = html.indexOf(close, start);
        if (end === -1) continue;
        const json = unescapeAttr(propsAttr!);
        found.push({
          from,
          key: segment.slice(segment.indexOf("[") + 1, -1),
          start,
          end: end + close.length,
          root: definition.root,
          props: definition.decodeProps(JSON.parse(json)),
        });
        signature += `${name}:${json};`;
      }
      if (found.length === 0) return html;

      // The islands' roots are untyped; the queries they hold need only `JsonApi`.
      const page = yield* (
        HtmlServer.renderToHtml(batchFor(signature, found), {} as never, {
          budget: BUDGET,
          key: "edge",
        }) as Effect.Effect<HtmlServer.Rendered<unknown>, unknown, JsonApi>
      ).pipe(
        Effect.provide(Layer.succeed(JsonApi, api)),
        Effect.orElseSucceed(() => undefined),
      );
      if (page === undefined || page.model === undefined) return html;

      // Each island's nodes, with its markers moved to its own root.
      const markers = (text: string) =>
        text.replace(/<!--([[\]])([^>]*)-->/g, (marker, side: string, path: string) => {
          const moved = unbatch(path);
          return moved === undefined ? marker : `<!--${side}${moved}-->`;
        });
      let out = html;
      // Spliced from the end, so earlier offsets stay valid.
      for (const { key, start, end } of [...found].reverse()) {
        const path = `${BATCH}/Island[${key}]`;
        const close = `<!--]${path}-->`;
        const from = page.html.indexOf(`<!--[${path}-->`);
        const to = page.html.indexOf(close, from);
        if (from === -1 || to === -1) return html;
        out =
          out.slice(0, start) + markers(page.html.slice(from, to + close.length)) + out.slice(end);
      }

      const owned = (p: string) => found.some(({ from }) => under(from)(p));
      for (const key of Object.keys(state))
        if (key.startsWith("/") && owned(key)) delete state[key];
      state["~deferred"] = (state["~deferred"] ?? []).filter((p: string) => !owned(p));
      if (state["~status"]) {
        for (const key of Object.keys(state["~status"]))
          if (owned(key)) delete state["~status"][key];
      }

      const fresh = page.state as Renderer.State & Record<string, any>;
      for (const [key, value] of Object.entries(fresh)) {
        const moved = unbatch(key);
        if (moved !== undefined) state[moved] = value;
      }
      state["~deferred"].push(
        ...(fresh["~deferred"] ?? []).flatMap((p: string) => unbatch(p) ?? []),
      );
      for (const [key, value] of Object.entries(fresh["~status"] ?? {})) {
        const moved = unbatch(key);
        if (moved !== undefined) (state["~status"] ??= {})[moved] = value;
      }
      const query = (state["~query"] ??= {}) as Record<string, QueryEntries>;
      for (const [id, entries] of Object.entries(
        (fresh["~query"] ?? {}) as Record<string, QueryEntries>,
      )) {
        const known = (query[id] ??= []);
        for (const entry of entries) if (!known.some((k) => k[0] === entry[0])) known.push(entry);
      }
      // Its query results are this request's, not the build's: the client keeps them instead of refetching.
      state["~static"] = false;

      return out.replace(
        STATE,
        (_, before: string, _json: string, after: string) =>
          before + HtmlServer.serializeState(state as Renderer.State) + after,
      );
    }),
  );

/**
 * `JsonApi` over the site Worker's binding to the Api Worker, for one request:
 * islands that read the same URL share one subrequest.
 */
export const apiOver = (
  fetcher: { fetch: (request: Request) => Promise<Response> },
  origin: string,
) => {
  const reads = new Map<string, Promise<unknown>>();
  const read = async (url: string) => {
    const response = await fetcher.fetch(new Request(new URL(url, origin)));
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return (await response.json()) as unknown;
  };
  return JsonApi.of({
    get: (url) =>
      Effect.tryPromise({
        try: () => {
          let pending = reads.get(url);
          if (!pending) reads.set(url, (pending = read(url)));
          return pending;
        },
        catch: (cause) => new JsonApiError({ url, reason: String(cause) }),
      }),
  });
};

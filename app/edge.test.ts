import { Html } from "@effect/ui/html";
import { Context, Effect, Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { describe, expect, it, vi } from "vite-plus/test";
import { emptyTopLists } from "./features/music/types";
import { JsonApi } from "./queries/JsonApi";
import { AppRoute } from "./routes";

vi.mock("./App", () => ({
  App: Html.component({
    name: "App",
    props: Schema.Struct({ route: AppRoute }),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) => h.div.children(h.p("page"), ScrobbleCount(h), Quiz(h, { props: { id: "q" } })),
  }),
}));

const { layerHttp } = await import("./island/server");
const { renderLiveIslands } = await import("./edge");
const { ScrobbleCount } = await import("./islands/ScrobbleCount");
const { Quiz } = await import("./islands/Quiz");

const scrobbles = (totalTracks: number) =>
  JsonApi.of({
    get: () => Effect.succeed({ ...emptyTopLists, stats: { ...emptyTopLists.stats, totalTracks } }),
  });

/** The page as the build prerenders it, with the scrobble count the build saw. */
const prerender = async (totalTracks: number) => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    layerHttp({
      budget: "1 second",
      document: (page) =>
        `<main>${page.html}</main><script type="application/json" id="state">${JSON.stringify(page.state)}</script>`,
    }).pipe(Layer.provide(Layer.succeed(JsonApi, scrobbles(totalTracks)))),
    { disableLogger: true },
  );
  try {
    const response = await handler(new Request("http://localhost/music"), Context.empty() as never);
    return await response.text();
  } finally {
    await dispose();
  }
};

const stateOf = (html: string) =>
  JSON.parse(/id="state">([\s\S]*?)<\/script>/.exec(html)![1]!) as Record<string, any>;

describe("live islands", () => {
  it("renders the music island with current data and ships its query result", async () => {
    const built = await prerender(1000);
    expect(built).toContain("1,000");

    const out = await renderLiveIslands(built, scrobbles(2345));
    expect(out).toContain("2,345");
    expect(out).not.toContain("1,000");

    const state = stateOf(out);
    // The island is now a root of its own, which is the path `app/island/hydrate.ts` mounts it at.
    const island = /data-island="ScrobbleCount"[^>]*><!--\[([^>]*)-->/.exec(out)![1]!;
    expect(island).toMatch(/^\/Island\[ScrobbleCount\w+\]$/);
    expect(Object.keys(state).filter((k) => k.includes("ScrobbleCount"))).toEqual(
      expect.arrayContaining([island, `${island}/ScrobbleCount[island]`]),
    );
    expect(
      Object.keys(state).some((k) => k.startsWith("/App/") && k.includes("ScrobbleCount")),
    ).toBe(false);
    expect(JSON.stringify(state["~query"]["music/GetTopLists"])).toContain('"totalTracks":2345');
    // Fresh results: the browser must keep them instead of refetching.
    expect(state["~static"]).toBe(false);

    // An island that is not live keeps its prerendered markup and state.
    expect(out).toMatch(/data-island="Quiz"[^>]*><!--\[\/App\/[^>]*Island\[Quiz/);
    expect(Object.keys(state).some((k) => k.startsWith("/App/") && k.includes("Quiz"))).toBe(true);
  });
});

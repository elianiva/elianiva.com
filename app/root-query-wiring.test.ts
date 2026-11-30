import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vite-plus/test";

describe("query wiring", () => {
  it("the heatmap and music render on the server; live GitHub rows are browser-only", async () => {
    const read = (f: string) => readFile(f, "utf8");
    // The heatmap's Layer is built on the server, so crawlers read it.
    expect(await read("app/pages/Home.ts")).not.toContain("server: false");
    // The site Worker renders the music islands with current data (`app/edge.ts`).
    for (const f of ["app/ui/music-body.ts", "app/ui/listening-cell.ts"]) {
      expect(await read(f), `${f} must render on the server`).not.toContain("server: false");
    }
    expect(await read("app/ui/based-row.ts")).toContain("server: false");
  });

  it("the site Worker forwards /api/* to the Api Worker, which holds the secrets", async () => {
    const runSource = await readFile("alchemy.run.ts", "utf8");
    expect(runSource).toMatch(/runWorkerFirst:\s*\[\s*"\/api\/\*",\s*"\/",\s*"\/music"\s*\]/);
    expect(runSource).toMatch(/env:\s*\{\s*API:/);
    const worker = await readFile("worker/worker.ts", "utf8");
    expect(worker).toContain('Config.Redacted("GH_TOKEN")');
    expect(worker).toContain('Config.Redacted("LASTFM_API_KEY")');
  });
});

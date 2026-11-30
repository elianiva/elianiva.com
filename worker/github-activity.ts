import { Effect } from "effect";
import type { GitHubActivity } from "./github-types";

const USERNAME = "elianiva";

const WEEK = 7 * 24 * 3_600_000;

type GitHubEvent = {
  type: string;
  repo: { name: string };
  created_at: string;
  payload: {
    commits?: { message: string }[];
    size?: number;
    ref_type?: string;
    ref?: string;
    release?: { tag_name: string };
    action?: string;
    pull_request?: { number: number; title: string; merged?: boolean };
  };
};

/** Picks the rows the status board shows out of the public events. */
export function parseActivity(
  body: unknown,
  now: number = Date.now(),
): Effect.Effect<GitHubActivity, Error> {
  if (!Array.isArray(body)) return Effect.fail(new Error("unexpected GitHub events shape"));
  const events = body as GitHubEvent[];
  const push = events.find((e) => e.type === "PushEvent");
  const release = events.find(
    (e) => e.type === "ReleaseEvent" || (e.type === "CreateEvent" && e.payload.ref_type === "tag"),
  );
  const starred = events.find((e) => e.type === "WatchEvent");
  // A pull request I opened or got merged in someone else's repo.
  const pr = events.find(
    (e) =>
      e.type === "PullRequestEvent" &&
      !e.repo.name.startsWith(`${USERNAME}/`) &&
      (e.payload.action === "opened" || e.payload.pull_request?.merged),
  );
  const since = now - WEEK;
  const counts = new Map<string, number>();
  for (const e of events) {
    if (e.type !== "PushEvent" || Date.parse(e.created_at) < since) continue;
    const n = e.payload.size ?? e.payload.commits?.length ?? 1;
    counts.set(e.repo.name, (counts.get(e.repo.name) ?? 0) + n);
  }
  const recent = [...counts]
    .map(([repo, commits]) => ({ repo, commits }))
    .sort((x, y) => y.commits - x.commits);
  return Effect.succeed({
    recent,
    starred: starred ? { repo: starred.repo.name, at: starred.created_at } : null,
    pr: pr?.payload.pull_request
      ? {
          repo: pr.repo.name,
          number: pr.payload.pull_request.number,
          title: pr.payload.pull_request.title,
          at: pr.created_at,
          merged: Boolean(pr.payload.pull_request.merged),
        }
      : null,
    push: push
      ? {
          repo: push.repo.name,
          at: push.created_at,
          message: push.payload.commits?.at(-1)?.message.split("\n")[0] ?? null,
        }
      : null,
    release: release
      ? {
          repo: release.repo.name,
          tag: release.payload.release?.tag_name ?? release.payload.ref ?? "",
          at: release.created_at,
        }
      : null,
  });
}

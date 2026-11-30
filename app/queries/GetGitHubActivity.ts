import { Query } from "@effect/ui";
import { Effect } from "effect";
import { emptyActivity, GitHubActivity } from "../features/github/activity";
import { JsonApi, readOr } from "./JsonApi";

/**
 * My latest public push, release and star. The Api Worker reads GitHub's events API with a token and caches
 * the picked rows, so a failed read gives the empty activity and the rows that
 * need it stay out. Components that show it are kept off the server render.
 */
export class GetGitHubActivity extends Query.Service<GetGitHubActivity>()(
  "github/GetGitHubActivity",
  { success: GitHubActivity, staleTime: "5 minutes" },
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const api = yield* JsonApi;
      return () => readOr(api, "/api/github/activity", GitHubActivity, emptyActivity);
    }),
  );
}

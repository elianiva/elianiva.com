import { Schema } from "effect";

/** My latest public activity on GitHub, read from its public events API. */
export const GitHubActivity = Schema.Struct({
  push: Schema.NullOr(
    Schema.Struct({
      repo: Schema.String,
      at: Schema.String,
      message: Schema.NullOr(Schema.String),
    }),
  ),
  release: Schema.NullOr(
    Schema.Struct({ repo: Schema.String, tag: Schema.String, at: Schema.String }),
  ),
  starred: Schema.NullOr(Schema.Struct({ repo: Schema.String, at: Schema.String })),
  pr: Schema.NullOr(
    Schema.Struct({
      repo: Schema.String,
      number: Schema.Number,
      title: Schema.String,
      at: Schema.String,
      merged: Schema.Boolean,
    }),
  ),
  /** Repos I pushed to in the last week, busiest first. */
  recent: Schema.Array(Schema.Struct({ repo: Schema.String, commits: Schema.Number })),
});
export type GitHubActivity = typeof GitHubActivity.Type;

export const emptyActivity: GitHubActivity = {
  push: null,
  release: null,
  starred: null,
  pr: null,
  recent: [],
};

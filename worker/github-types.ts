export type GitHubPullRequest = {
  id: string;
  number: number;
  title: string;
  state: "open" | "closed" | "merged";
  merged_at: string | null;
  created_at: string;
  updated_at: string;
  url: string;
  repository: {
    name: string;
    full_name: string;
    url: string;
    stargazerCount: number;
  };
  user: {
    login: string;
    url: string;
  };
  additions: number;
  deletions: number;
  changed_files: number;
};

export type RepositoryContributions = {
  repository: GitHubPullRequest["repository"];
  prs: GitHubPullRequest[];
  mergedCount: number;
  /** ISO timestamp of the newest merged pull request, used for recency ordering. */
  lastMergedAt: string;
};

/** One entry per repository, most recently merged first. */
export type GroupedPRs = RepositoryContributions[];

export type PRContributionsResponse = {
  user: {
    contributionsCollection: {
      pullRequestContributionsByRepository: Array<{
        repository: {
          name: string;
          nameWithOwner: string;
          url: string;
          stargazerCount: number;
        };
        contributions: {
          nodes: Array<{
            pullRequest: {
              id: string;
              number: number;
              title: string;
              state: string;
              mergedAt: string | null;
              createdAt: string;
              updatedAt: string;
              url: string;
              additions: number;
              deletions: number;
              changedFiles: number;
              repository: {
                name: string;
                nameWithOwner: string;
                url: string;
                stargazerCount: number;
              };
              author: {
                login: string;
                url: string;
              };
            };
          } | null>;
        };
      }>;
    };
  };
};

export type ContributionDay = {
  date: string;
  contributionCount: number;
  contributionLevel:
    | "NONE"
    | "FIRST_QUARTILE"
    | "SECOND_QUARTILE"
    | "THIRD_QUARTILE"
    | "FOURTH_QUARTILE";
};

export type GitHubContributionsResponse = {
  user: {
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: number;
        weeks: {
          contributionDays: ContributionDay[];
        }[];
      };
    };
  };
};

/** My latest public activity, picked out of GitHub's public events. */
export type GitHubActivity = {
  push: { repo: string; at: string; message: string | null } | null;
  release: { repo: string; tag: string; at: string } | null;
  starred: { repo: string; at: string } | null;
  pr: { repo: string; number: number; title: string; at: string; merged: boolean } | null;
  /** Repos pushed to in the last week, busiest first. */
  recent: { repo: string; commits: number }[];
};

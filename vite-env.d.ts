/// <reference types="vite/client" />

/** The site's latest commits, newest first, and its commit count. Set in vite.config.ts. */
declare const __SITE_HISTORY__: {
  total: number;
  commits: { hash: string; date: string; subject: string }[];
};

---
title: Quorum
date: 2026-10-17
description: Play an incremental systems design game. Start with one server in a garage and fix bottlenecks until the company goes public.
source: https://github.com/elianiva/quorum
demo: https://playquorum.dev
type: personal
featured: true
stack:
  - ["Effect", "https://effect.website"]
  - ["Panda CSS", "https://panda-css.com"]
  - ["Cloudflare Workers", "https://www.cloudflare.com/workers/"]
  - ["Alchemy", "https://alchemy.run"]
cv:
  pinned: true
  period: ["2026-10", null]
  details:
    - Built an incremental systems design game where players scale a startup from one server to IPO by fixing bottlenecks in a flow-network simulation
    - Modelled real behaviour across 10 runtimes, such as PHP-FPM workers, Node.js event-loop stalls, and JVM warm-up
---

## Background

Quorum teaches systems design to software engineers through an incremental game. You found a startup with one virtual machine in a garage. Users send requests, you wire components on a board, and you fix one bottleneck after another until the company serves billions of people and goes public.

Every mechanic comes from real system behaviour. PHP-FPM workers wait on the database, a Node.js event loop stalls on bcrypt, a JVM crawls until it warms up, and an average hides the p99. If a pager has ever woken you at 3 AM, you know the problems. The game asks you to fix them with numbers.

## How it plays

- The simulation runs as a flow network. One node limits the most revenue at any time, and the board marks it and says why: CPU, credits, RAM, workers, or connections.
- Each fix moves the bottleneck. A cache removes database load and adds stale reads. A read replica adds capacity and adds replication lag.
- Each app server runs a stack, a runtime and a framework. No stack strictly beats another.
- You need no account. A company lives in your browser, and you can copy it out as text to back it up.

The [Quorum Wiki](https://wiki.playquorum.dev) explains how to play and doubles as a free systems design reference.

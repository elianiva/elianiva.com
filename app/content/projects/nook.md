---
title: Nook
date: 2026-10-03
description: Review flashcards in a fast, simple SRS app. Import an Anki deck, schedule it with FSRS, and keep going offline as a PWA.
source: https://github.com/elianiva/nook
demo: https://nook.elianiva.com
type: personal
featured: true
stack:
  - ["Foldkit", "https://foldkit.dev"]
  - ["Effect", "https://effect.website"]
  - ["Cloudflare Workers", "https://www.cloudflare.com/workers/"]
  - ["Cloudflare D1", "https://developers.cloudflare.com/d1/"]
  - ["Alchemy", "https://alchemy.run"]
---

## Background

Nook helps you memorise things through spaced repetition. You import an Anki deck, review the cards with FSRS-6 scheduling, and it keeps working when your connection drops. I built it as one app for one person: your collection lives in your own Cloudflare account, so you never sign up, set a password, or manage an account.

I built this by prompting [Amp](https://ampcode.com) and wrote no code by hand. See my setup on [/uses](/uses).

## What it does

- Imports modern `.apkg` decks, including note templates, styling, and media
- Schedules new cards with FSRS-6 (Nook does not carry over Anki scheduling history, so imported cards start as new)
- Prefetches the next 200 cards into IndexedDB so reviewing never waits for the network
- Installs as a PWA, and syncs the grades you made offline when you reconnect
- Undoes the last grade, sets per-day limits, and exports the whole collection as JSON

## Decisions

The repo keeps its design decisions as ADRs in [`docs/adr`](https://github.com/elianiva/nook/tree/main/docs/adr). Four of them:

- **Review from a prefetched queue**: the device grades cards against a local queue instead of waiting for a round trip
- **The server orders reviews**: every grade appends a row to a review log and the server ignores replays, so conflicts have no other path
- **D1 with `batch()` instead of transactions**: D1 doesn't have transactions, so multi-statement writes go through one batch
- **Queries own their fetch state**: each read holds its last answer, reloads in place, and ignores a late response from an older request

A Worker can't read an `.apkg` archive, because workerd only stubs `node:sqlite`. So the import runs in a Web Worker in the browser and streams notes, cards, and media into D1 and R2 in batches. The archive's content hash keys the import, so importing the same file twice overwrites instead of duplicating, and a run that fails halfway resumes where it stopped.

## Not done yet

Nook has no card editor. You import cards, but you can't write or delete them yet.

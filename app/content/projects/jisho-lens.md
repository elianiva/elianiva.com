---
title: Jisho Lens
date: 2026-12-23
description: Look up Japanese words on any Android screen.
source: https://github.com/elianiva/jisho-lens
demo: https://lens.elianiva.com
type: personal
featured: true
image: cover.webp
stack:
  - ["Kotlin", "https://kotlinlang.org"]
  - ["Jetpack Compose", "https://developer.android.com/compose"]
  - ["ONNX Runtime", "https://onnxruntime.ai"]
  - ["SQLite", "https://sqlite.org"]
cv:
  period: ["2026-11", null]
  details:
    - Rewrote a Yomitan-style Japanese dictionary app for Android natively, with a screen lens that reads text in any app through the Assist API
    - Ran PP-OCRv5 on-device on ONNX Runtime, 2.5x faster after rework, with Kuromoji segmentation, deinflection, and Yomitan dictionary import
---

## Background

Jisho Lens reads Japanese on any Android screen and looks words up in [Yomitan](https://github.com/yomidevs/yomitan) dictionaries. Open it over a chat, a game, or a web page, tap a word, and read the entry.

I built the first version with Flutter and released it in 2022. For version 2, I rewrote it natively in Kotlin and Jetpack Compose and released it in December 2026.

## What it does

- Freezes the current screen and highlights its Japanese when you use Android's assistant gesture. Tap a word, or slide a finger along a line.
- Shows furigana in study mode, underlines the words you don't know, and counts the ones you do.
- Reads from the camera, photos, text files, and subtitles.
- Finds the dictionary form of conjugated words. 食べさせられた finds 食べる, and the entry shows each step in between.
- Adds a word to AnkiDroid with its reading, meanings, pitch accent, and the sentence you found it in.
- Brings back words you looked up after 1, 3, 7, 16, and 35 days.

## How it works

The lens uses Android's Assist API, so it needs no screen sharing or accessibility service. Android takes the screenshot and hands it to the app, which keeps it in memory and drops it when the lens closes.

PP-OCRv5 reads the text on the phone through ONNX Runtime. Kuromoji splits it into words, and SQLite stores and searches the imported dictionaries. The app goes online only to download dictionaries and a font for the headwords.

It needs Android 8.0 or later on a 64-bit ARM phone. Some apps, such as banking apps, block screenshots, so the lens can't read them.

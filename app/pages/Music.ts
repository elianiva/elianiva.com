import { Html } from "@effect/ui/html";
import { Schema } from "effect";
import { ogPageImageUrl, seoHead } from "../lib/seo";
import { MusicBody } from "../islands/MusicBody";
import { ScrobbleCount } from "../islands/ScrobbleCount";
import { Box } from "../ui/box";
import { KIKU_URL, ext, textLink } from "../ui/music-body";
import { PageHead } from "../ui/pagehead";

export const Music = Html.component({
  name: "Music",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  head: () => [
    ...seoHead({
      title: "Music",
      description: "See what I played recently, scrobbled with Kiku",
      ogImage: ogPageImageUrl("music"),
      path: "/music",
    }),
  ],
  view: (h) =>
    Box(h).children(
      PageHead(h, {
        title: "Music",
        tone: "pink",
        kicker: [
          "Just vibes, pure vibes. I scrobble them with ",
          h.a
            .attrs({ href: KIKU_URL, ...ext })
            .class(textLink)
            .children("kiku"),
          ".",
        ],
        aside: [ScrobbleCount(h)],
      }),
      MusicBody(h),
    ),
});

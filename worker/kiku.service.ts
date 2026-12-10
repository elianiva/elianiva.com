import { Context, Duration, Effect, Layer } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { KvCache } from "./cache";
import type {
  MusicData,
  Scrobble,
  TopAlbumItem,
  TopArtistItem,
  TopListsData,
  TopTrackItem,
} from "./music-types";

/** Kiku (github.com/elianiva/kiku) speaks the ListenBrainz API; its reads are per user. */
const API_BASE = "https://kiku.elianiva.com/api/listenbrainz/1";
const KIKU_USER = "elianiva";

const EMPTY_TRACKS: MusicData = { tracks: [], total: 0 };
const EMPTY_TOP_LISTS: TopListsData = {
  stats: { uniqueArtists: 0, uniqueAlbums: 0, totalTracks: 0 },
  topArtists: [],
  topAlbums: [],
  topTracks: [],
  topArtistsYear: [],
  topAlbumsYear: [],
  topTracksYear: [],
};

type TrackMetadata = {
  artist_name: string;
  track_name: string;
  release_name: string | null;
  additional_info: Record<string, unknown>;
  cover_url: string | null;
};

type ListensResp = {
  payload: { listens: Array<{ listened_at: number; track_metadata: TrackMetadata }> };
};
type PlayingNowResp = { payload: { listens: Array<{ track_metadata: TrackMetadata }> } };
type ListenCountResp = { payload: { count: number } };
type ArtistsResp = {
  payload: {
    total_artist_count: number;
    artists: Array<{ artist_name: string; listen_count: number }>;
  };
};
type ReleasesResp = {
  payload: {
    total_release_count: number;
    releases: Array<{
      release_name: string;
      artist_name: string;
      listen_count: number;
      cover_url: string | null;
      page_url: string | null;
    }>;
  };
};
type RecordingsResp = {
  payload: {
    recordings: Array<{
      track_name: string;
      artist_name: string;
      listen_count: number;
      cover_url: string | null;
    }>;
  };
};

/** Kiku's range for the site's two periods. `year` is the last 365 days. */
type Range = "all_time" | "year";

const scrobbleOf = (meta: TrackMetadata, listenedAt: number | null): Scrobble => {
  const origin = meta.additional_info["origin_url"];
  return {
    track: meta.track_name,
    artist: meta.artist_name,
    album: meta.release_name ?? "",
    url: typeof origin === "string" && origin !== "" ? origin : null,
    art: meta.cover_url,
    nowPlaying: listenedAt === null,
    ts: listenedAt === null ? null : new Date(listenedAt * 1000).toISOString(),
  };
};

const sameTrack = (a: TrackMetadata, b: TrackMetadata) =>
  a.artist_name.toLowerCase() === b.artist_name.toLowerCase() &&
  a.track_name.toLowerCase() === b.track_name.toLowerCase();

export class Kiku extends Context.Service<
  Kiku,
  {
    readonly getRecentTracks: () => Effect.Effect<MusicData>;
    readonly getTopListsData: () => Effect.Effect<TopListsData>;
  }
>()("Kiku") {
  /** Kiku's reads are public, as on ListenBrainz, so the service needs no credentials. */
  static readonly layer = Layer.effect(
    Kiku,
    Effect.gen(function* () {
      const client = yield* HttpClient.HttpClient;
      const cache = yield* KvCache;

      const fetchJson = Effect.fn("Kiku.fetchJson")(function* <R>(path: string) {
        const resp = yield* client
          .get(`${API_BASE}${path}`, {
            headers: { "User-Agent": "elianiva.com" },
          })
          .pipe(Effect.timeout("5 seconds"));
        yield* HttpClientResponse.filterStatusOk(resp);
        return (yield* resp.json) as R;
      });

      const getRecentTracks = Effect.fn("Kiku.getRecentTracks")(function* () {
        return yield* cache.getOrElse({
          key: "kiku:recent",
          ttl: Duration.minutes(2),
          fallback: EMPTY_TRACKS,
          load: Effect.gen(function* () {
            const [listens, playing, count] = yield* Effect.all(
              [
                // `/music` renders every track on the edge, and each costs CPU there: 30 fill its grid.
                fetchJson<ListensResp>(`/user/${KIKU_USER}/listens?count=30`),
                fetchJson<PlayingNowResp>(`/user/${KIKU_USER}/playing-now`),
                fetchJson<ListenCountResp>(`/user/${KIKU_USER}/listen-count`),
              ],
              { concurrency: "unbounded" },
            );
            const history = listens.payload.listens.map((l) =>
              scrobbleOf(l.track_metadata, l.listened_at),
            );
            const now = playing.payload.listens[0]?.track_metadata;
            const latest = listens.payload.listens[0]?.track_metadata;
            if (now) {
              // Scrobblers submit a listen halfway through the track, while it still plays.
              // That listen carries the release and cover, so it stands for the playing track.
              const submitted = latest !== undefined && sameTrack(now, latest);
              if (submitted) history.shift();
              history.unshift(scrobbleOf(submitted ? latest : now, null));
            }
            return { tracks: history, total: count.payload.count };
          }),
        });
      });

      const stats = <R>(kind: string, range: Range) =>
        fetchJson<R>(`/stats/user/${KIKU_USER}/${kind}?range=${range}&count=5`);

      const getTop = Effect.fn("Kiku.getTop")(function* (range: Range) {
        const [artists, releases, recordings] = yield* Effect.all(
          [
            stats<ArtistsResp>("artists", range),
            stats<ReleasesResp>("releases", range),
            stats<RecordingsResp>("recordings", range),
          ],
          { concurrency: "unbounded" },
        );
        return {
          totalArtists: artists.payload.total_artist_count,
          totalAlbums: releases.payload.total_release_count,
          artists: artists.payload.artists.map((a): TopArtistItem => ({
            name: a.artist_name,
            playcount: a.listen_count,
            url: null,
            image: null,
          })),
          albums: releases.payload.releases.map((r): TopAlbumItem => ({
            name: r.release_name,
            artist: r.artist_name,
            playcount: r.listen_count,
            url: r.page_url,
            image: r.cover_url,
          })),
          tracks: recordings.payload.recordings.map((t): TopTrackItem => ({
            name: t.track_name,
            artist: t.artist_name,
            playcount: t.listen_count,
            url: null,
            image: t.cover_url,
          })),
        };
      });

      const getTopListsData = Effect.fn("Kiku.getTopListsData")(function* () {
        return yield* cache.getOrElse({
          key: "kiku:top",
          ttl: Duration.hours(1),
          fallback: EMPTY_TOP_LISTS,
          load: Effect.gen(function* () {
            const [all, year, count] = yield* Effect.all(
              [
                getTop("all_time"),
                getTop("year"),
                fetchJson<ListenCountResp>(`/user/${KIKU_USER}/listen-count`),
              ],
              { concurrency: "unbounded" },
            );
            return {
              stats: {
                uniqueArtists: all.totalArtists,
                uniqueAlbums: all.totalAlbums,
                totalTracks: count.payload.count,
              },
              topArtists: all.artists,
              topAlbums: all.albums,
              topTracks: all.tracks,
              topArtistsYear: year.artists,
              topAlbumsYear: year.albums,
              topTracksYear: year.tracks,
            } satisfies TopListsData;
          }),
        });
      });

      return { getRecentTracks, getTopListsData };
    }),
  );
}

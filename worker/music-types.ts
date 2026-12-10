export type Scrobble = {
  track: string;
  artist: string;
  album: string;
  url: string | null;
  art: string | null;
  nowPlaying: boolean;
  ts: string | null;
};

export type TopArtistItem = {
  name: string;
  playcount: number;
  url: string | null;
  image: string | null;
};

export type TopAlbumItem = {
  name: string;
  artist: string;
  playcount: number;
  url: string | null;
  image: string | null;
};

export type TopTrackItem = {
  name: string;
  artist: string;
  playcount: number;
  url: string | null;
  image: string | null;
};

export type MusicData = {
  tracks: Scrobble[];
  total: number;
};

export type TopListsData = {
  stats: {
    uniqueArtists: number;
    uniqueAlbums: number;
    totalTracks: number;
  };
  topArtists: TopArtistItem[];
  topAlbums: TopAlbumItem[];
  topTracks: TopTrackItem[];
  topArtistsYear: TopArtistItem[];
  topAlbumsYear: TopAlbumItem[];
  topTracksYear: TopTrackItem[];
};

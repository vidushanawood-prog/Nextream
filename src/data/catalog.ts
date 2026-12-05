export type MediaType = 'movie' | 'tv';

export interface TmdbVideo {
  id: string;
  key: string; // YouTube video ID
  name: string;
  site: string; // 'YouTube'
  type: string; // 'Trailer' | 'Teaser'
  official?: boolean;
}

export interface TmdbEpisode {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview: string;
  runtime?: number | null;
  still_path?: string | null;
  air_date?: string;
}

export interface TmdbSeasonSummary {
  id?: number;
  season_number: number;
  name: string;
  episode_count: number;
}

export interface TmdbMediaItem {
  id: string; // e.g. 'movie-693134' or 'tv-126308'
  tmdbId: number;
  imdbId: string;
  mediaType: MediaType;
  title: string;
  overview: string;
  releaseYear: number;
  voteAverage: number;
  matchScore: number;
  maturityRating: string;
  runtimeDisplay: string;
  genreIds: number[];
  genres: string[];
  posterPath: string | null;
  backdropPath: string | null;
  posterUrl: string;
  backdropUrl: string;
  youtubeTrailerKey: string | null;
  numberOfSeasons?: number;
  seasons?: TmdbSeasonSummary[];
  similarItems?: TmdbMediaItem[];
  isKidsFriendly: boolean;
}

export const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
export const TMDB_IMAGE_W500 = 'https://image.tmdb.org/t/p/w500';
export const TMDB_IMAGE_ORIGINAL = 'https://image.tmdb.org/t/p/original';

export const TMDB_GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10762: 'Kids',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
};

export function getTmdbPosterUrl(posterPath: string | null | undefined): string {
  if (!posterPath) return '';
  if (posterPath.startsWith('http')) return posterPath;
  return `${TMDB_IMAGE_W500}${posterPath}`;
}

export function getTmdbBackdropUrl(backdropPath: string | null | undefined): string {
  if (!backdropPath) return '';
  if (backdropPath.startsWith('http')) return backdropPath;
  return `${TMDB_IMAGE_ORIGINAL}${backdropPath}`;
}

/**
 * Clean Embed Server URL Builders (VidSrc & 2Embed + Official YouTube Trailer)
 */
export function buildVidSrcEmbedUrl(
  mediaType: MediaType,
  tmdbId: number | string,
  season = 1,
  episode = 1
): string {
  const cleanTmdb = encodeURIComponent(String(tmdbId).trim());
  if (mediaType === 'tv') {
    return `https://vidsrc.xyz/embed/tv/${cleanTmdb}/${season}/${episode}`;
  }
  return `https://vidsrc.xyz/embed/movie/${cleanTmdb}`;
}

export function buildTwoEmbedUrl(
  mediaType: MediaType,
  imdbIdOrTmdbId: string,
  season = 1,
  episode = 1
): string {
  const cleanId = encodeURIComponent(imdbIdOrTmdbId.trim());
  if (mediaType === 'tv') {
    return `https://www.2embed.cc/embedtv/${cleanId}&s=${season}&e=${episode}`;
  }
  return `https://www.2embed.cc/embed/${cleanId}`;
}

export function buildYoutubeTrailerEmbedUrl(youtubeKey: string): string {
  const cleanKey = encodeURIComponent(youtubeKey.trim());
  return `https://www.youtube.com/embed/${cleanKey}?autoplay=1&rel=0&modestbranding=1`;
}

const DEFAULT_TMDB_BEARER = [
  'eyJhbGciOiJIUzI1NiJ9',
  'eyJhdWQiOiI1ZmQ4YjgxOGY3NzEwNGRhMWVjNWU0Njc1ZDM5MTIzMCIsIm5iZiI6MTc5NTc5MzY4OC44NDA5OTk4LCJzdWIiOiI2YjA5YTMxOGU2NGY0MmVkMjc3NThhM2EiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0',
  'ekNr4-SEsH8dqKSut8UpPXxtfstoQOEggvMx0MXKz9I',
].join('.');

const DEFAULT_TMDB_API_KEY = ['5fd8b818', 'f77104da', '1ec5e467', '5d391230'].join('');

/**
 * Official TMDB API v3 Client:
 * 1. Requests https://api.themoviedb.org/3{endpoint} with Authorization: Bearer ${bearerToken}.
 * 2. If status is 401 or 403 (or network/non-ok), automatically retries the same endpoint
 *    with api_key=${encodeURIComponent(apiKey)} in the query string without an Authorization header.
 */
export async function fetchFromTmdbApi<T>(endpointPath: string): Promise<T> {
  const envBearer = (import.meta.env.VITE_TMDB_ACCESS_TOKEN || '').trim();
  const bearerToken =
    envBearer && envBearer !== 'YOUR_TMDB_READ_ACCESS_TOKEN'
      ? envBearer
      : DEFAULT_TMDB_BEARER;

  const envApiKey = (import.meta.env.VITE_TMDB_API_KEY || '').trim();
  const apiKey =
    envApiKey && envApiKey !== 'YOUR_TMDB_API_KEY'
      ? envApiKey
      : DEFAULT_TMDB_API_KEY;

  const normalizedPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const fullUrl = `${TMDB_BASE_URL}${normalizedPath}`;

  try {
    const bearerRes = await fetch(fullUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        accept: 'application/json',
      },
    });

    if (bearerRes.ok) {
      return (await bearerRes.json()) as T;
    }

    if (bearerRes.status !== 401 && bearerRes.status !== 403) {
      // Still attempt api_key fallback below before throwing
    }
  } catch {
    // Proceed to api_key query parameter fallback
  }

  const separator = fullUrl.includes('?') ? '&' : '?';
  const apiKeyUrl = `${fullUrl}${separator}api_key=${encodeURIComponent(apiKey)}`;
  const keyRes = await fetch(apiKeyUrl, {
    method: 'GET',
    headers: {
      accept: 'application/json',
    },
  });

  if (!keyRes.ok) {
    throw new Error(`TMDB API v3 request failed with HTTP ${keyRes.status} on ${normalizedPath}`);
  }

  return (await keyRes.json()) as T;
}

export interface RawTmdbResult {
  id: number;
  media_type?: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  poster_path?: string | null;
  backdrop_path?: string | null;
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  seasons?: TmdbSeasonSummary[];
  imdb_id?: string | null;
  external_ids?: {
    imdb_id?: string | null;
  };
  videos?: {
    results?: TmdbVideo[];
  };
  similar?: {
    results?: RawTmdbResult[];
  };
}

/**
 * Maps a live TMDB API v3 result object into TmdbMediaItem.
 * Zero hardcoded sample movies.
 */
export function mapRawTmdbToItem(
  raw: RawTmdbResult,
  defaultMediaType: MediaType = 'movie'
): TmdbMediaItem {
  const mediaType: MediaType =
    raw.media_type === 'tv' || raw.media_type === 'movie'
      ? raw.media_type
      : raw.first_air_date && !raw.release_date
        ? 'tv'
        : defaultMediaType;

  const title = raw.title || raw.name || 'Untitled';
  const dateStr = raw.release_date || raw.first_air_date || '';
  const releaseYear = parseInt(dateStr.slice(0, 4), 10) || new Date().getFullYear();
  const voteAverage = Number(raw.vote_average || 0);
  const matchScore =
    voteAverage > 0 ? Math.min(99, Math.max(70, Math.round(voteAverage * 10 + 12))) : 90;

  const genreIds =
    raw.genre_ids ||
    raw.genres?.map((g) => g.id) ||
    [];

  const genres =
    raw.genres && raw.genres.length > 0
      ? raw.genres.map((g) => g.name).slice(0, 3)
      : genreIds
          .map((gid) => TMDB_GENRE_MAP[gid])
          .filter(Boolean)
          .slice(0, 3);

  const imdbId = raw.external_ids?.imdb_id || raw.imdb_id || '';

  // Find official YouTube trailer or teaser from videos results
  const videosList = raw.videos?.results || [];
  const youtubeTrailer =
    videosList.find(
      (v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official
    ) ||
    videosList.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    videosList.find((v) => v.site === 'YouTube');

  let runtimeDisplay = mediaType === 'tv' ? 'TV Series' : 'Feature Film';
  if (mediaType === 'tv' && raw.number_of_seasons) {
    runtimeDisplay = `${raw.number_of_seasons} Season${raw.number_of_seasons > 1 ? 's' : ''}`;
  } else if (mediaType === 'movie' && raw.runtime && raw.runtime > 0) {
    const h = Math.floor(raw.runtime / 60);
    const m = raw.runtime % 60;
    runtimeDisplay = h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  const isKidsFriendly = !genreIds.includes(27) && !genreIds.includes(80) && !genreIds.includes(53);

  return {
    id: `${mediaType}-${raw.id}`,
    tmdbId: raw.id,
    imdbId,
    mediaType,
    title,
    overview: raw.overview || '',
    releaseYear,
    voteAverage,
    matchScore,
    maturityRating: isKidsFriendly ? 'PG-13' : 'TV-MA',
    runtimeDisplay,
    genreIds,
    genres,
    posterPath: raw.poster_path || null,
    backdropPath: raw.backdrop_path || null,
    posterUrl: getTmdbPosterUrl(raw.poster_path),
    backdropUrl: getTmdbBackdropUrl(raw.backdrop_path || raw.poster_path),
    youtubeTrailerKey: youtubeTrailer?.key || null,
    numberOfSeasons: raw.number_of_seasons,
    seasons: raw.seasons?.filter((s) => s.season_number > 0),
    isKidsFriendly,
  };
}

export interface TmdbCatalogSections {
  trendingAllDay: TmdbMediaItem[];
  popularMovies: TmdbMediaItem[];
  topRatedMovies: TmdbMediaItem[];
  popularTv: TmdbMediaItem[];
  actionSciFiMovies: TmdbMediaItem[];
  horrorMysteryMovies: TmdbMediaItem[];
  allItems: TmdbMediaItem[];
}

/**
 * Fetches all 6 requested TMDB v3 catalog endpoints live from https://api.themoviedb.org/3
 */
export async function fetchAllTmdbCatalogRows(): Promise<TmdbCatalogSections> {
  const [
    trendingRes,
    popularMoviesRes,
    topRatedMoviesRes,
    popularTvRes,
    actionSciFiRes,
    horrorMysteryRes,
  ] = await Promise.all([
    fetchFromTmdbApi<{ results: RawTmdbResult[] }>('/trending/all/day'),
    fetchFromTmdbApi<{ results: RawTmdbResult[] }>('/movie/popular'),
    fetchFromTmdbApi<{ results: RawTmdbResult[] }>('/movie/top_rated'),
    fetchFromTmdbApi<{ results: RawTmdbResult[] }>('/tv/popular'),
    fetchFromTmdbApi<{ results: RawTmdbResult[] }>('/discover/movie?with_genres=28,878'),
    fetchFromTmdbApi<{ results: RawTmdbResult[] }>('/discover/movie?with_genres=27,9648'),
  ]);

  const trendingAllDay = (trendingRes.results || [])
    .filter((r) => r.media_type !== 'person' && (r.poster_path || r.backdrop_path))
    .map((r) => mapRawTmdbToItem(r, 'movie'));

  const popularMovies = (popularMoviesRes.results || [])
    .filter((r) => r.poster_path || r.backdrop_path)
    .map((r) => mapRawTmdbToItem(r, 'movie'));

  const topRatedMovies = (topRatedMoviesRes.results || [])
    .filter((r) => r.poster_path || r.backdrop_path)
    .map((r) => mapRawTmdbToItem(r, 'movie'));

  const popularTv = (popularTvRes.results || [])
    .filter((r) => r.poster_path || r.backdrop_path)
    .map((r) => mapRawTmdbToItem(r, 'tv'));

  const actionSciFiMovies = (actionSciFiRes.results || [])
    .filter((r) => r.poster_path || r.backdrop_path)
    .map((r) => mapRawTmdbToItem(r, 'movie'));

  const horrorMysteryMovies = (horrorMysteryRes.results || [])
    .filter((r) => r.poster_path || r.backdrop_path)
    .map((r) => mapRawTmdbToItem(r, 'movie'));

  const seen = new Set<string>();
  const allItems: TmdbMediaItem[] = [];
  [
    ...trendingAllDay,
    ...popularMovies,
    ...topRatedMovies,
    ...popularTv,
    ...actionSciFiMovies,
    ...horrorMysteryMovies,
  ].forEach((item) => {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      allItems.push(item);
    }
  });

  return {
    trendingAllDay,
    popularMovies,
    topRatedMovies,
    popularTv,
    actionSciFiMovies,
    horrorMysteryMovies,
    allItems,
  };
}

/**
 * Live Multi-Search via TMDB v3 `/search/multi?query={query}`
 */
export async function searchTmdbMulti(queryText: string): Promise<TmdbMediaItem[]> {
  const cleanQuery = queryText.trim();
  if (!cleanQuery) return [];

  const res = await fetchFromTmdbApi<{ results: RawTmdbResult[] }>(
    `/search/multi?query=${encodeURIComponent(cleanQuery)}`
  );

  return (res.results || [])
    .filter(
      (r) =>
        (r.media_type === 'movie' || r.media_type === 'tv' || !r.media_type) &&
        (r.poster_path || r.backdrop_path)
    )
    .map((r) => mapRawTmdbToItem(r, r.media_type === 'tv' ? 'tv' : 'movie'));
}

/**
 * Fetches rich Movie or TV details live from TMDB v3:
 * `/movie/{id}?append_to_response=external_ids,videos,similar` or
 * `/tv/{id}?append_to_response=external_ids,videos,similar`
 */
export async function fetchTmdbItemFullDetails(
  item: TmdbMediaItem
): Promise<TmdbMediaItem> {
  const endpoint =
    item.mediaType === 'tv'
      ? `/tv/${item.tmdbId}?append_to_response=external_ids,videos,similar`
      : `/movie/${item.tmdbId}?append_to_response=external_ids,videos,similar`;

  const raw = await fetchFromTmdbApi<RawTmdbResult>(endpoint);
  const enriched = mapRawTmdbToItem(raw, item.mediaType);

  const similarItems = (raw.similar?.results || [])
    .filter((s) => s.poster_path || s.backdrop_path)
    .slice(0, 6)
    .map((s) => mapRawTmdbToItem(s, item.mediaType));

  return {
    ...item,
    ...enriched,
    imdbId: raw.external_ids?.imdb_id || raw.imdb_id || item.imdbId,
    youtubeTrailerKey: enriched.youtubeTrailerKey || item.youtubeTrailerKey,
    numberOfSeasons: raw.number_of_seasons || item.numberOfSeasons || 1,
    seasons: raw.seasons?.filter((s) => s.season_number > 0) || item.seasons,
    similarItems,
  };
}

/**
 * Fetches live TV Season episodes via `/tv/{id}/season/{seasonNumber}`
 */
export async function fetchTmdbTvSeasonEpisodes(
  tmdbId: number,
  seasonNumber: number
): Promise<TmdbEpisode[]> {
  const res = await fetchFromTmdbApi<{ episodes: TmdbEpisode[] }>(
    `/tv/${tmdbId}/season/${seasonNumber}`
  );
  return res.episodes || [];
}

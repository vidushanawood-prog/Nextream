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
  runtime: number;
  still_path?: string | null;
  air_date?: string;
}

export interface TmdbSeason {
  season_number: number;
  name: string;
  episode_count: number;
  episodes: TmdbEpisode[];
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
  youtubeTrailerKey: string;
  numberOfSeasons?: number;
  seasons?: TmdbSeason[];
  similarItems?: TmdbMediaItem[];
  isKidsFriendly: boolean;
}

export const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
export const TMDB_IMAGE_W500 = 'https://image.tmdb.org/t/p/w500';
export const TMDB_IMAGE_ORIGINAL = 'https://image.tmdb.org/t/p/original';

export const HERO_BACKDROP_IMAGE =
  '/src/assets/images/hero_cinematic_backdrop_1796466131970.jpg';
export const POSTER_EXTRACTION =
  '/src/assets/images/poster_movie_extraction_1796466133565.jpg';
export const POSTER_CHRONICLES =
  '/src/assets/images/poster_series_chronicles_1796466132215.jpg';
export const POSTER_COSMIC =
  '/src/assets/images/poster_movie_cosmic_1796466133892.jpg';
export const POSTER_SHOGUNATE =
  '/src/assets/images/poster_series_shogunate_1796466133708.jpg';
export const POSTER_HEIST =
  '/src/assets/images/poster_movie_heist_1796466134718.jpg';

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
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10765: 'Sci-Fi & Fantasy',
  10768: 'War & Politics',
};

export function getTmdbPosterUrl(posterPath: string | null | undefined, fallbackUrl: string): string {
  if (!posterPath) return fallbackUrl;
  if (posterPath.startsWith('http') || posterPath.startsWith('/src/')) return posterPath;
  return `${TMDB_IMAGE_W500}${posterPath}`;
}

export function getTmdbBackdropUrl(
  backdropPath: string | null | undefined,
  fallbackUrl: string
): string {
  if (!backdropPath) return fallbackUrl;
  if (backdropPath.startsWith('http') || backdropPath.startsWith('/src/')) return backdropPath;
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
  imdbId: string,
  season = 1,
  episode = 1
): string {
  const cleanImdb = encodeURIComponent(imdbId.trim());
  if (mediaType === 'tv') {
    return `https://www.2embed.cc/embedtv/${cleanImdb}&s=${season}&e=${episode}`;
  }
  return `https://www.2embed.cc/embed/${cleanImdb}`;
}

export function buildYoutubeTrailerEmbedUrl(youtubeKey: string): string {
  const cleanKey = encodeURIComponent((youtubeKey || 'Way9Dexny3w').trim());
  return `https://www.youtube.com/embed/${cleanKey}?autoplay=1&rel=0&modestbranding=1`;
}

/**
 * Core TMDB API v3 Fetcher using Authorization: Bearer header
 */
export async function fetchFromTmdbApi<T>(endpointPath: string): Promise<T> {
  const accessToken =
    import.meta.env.VITE_TMDB_ACCESS_TOKEN || 'YOUR_TMDB_READ_ACCESS_TOKEN';

  const url = endpointPath.startsWith('http')
    ? endpointPath
    : `${TMDB_BASE_URL}${endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`TMDB API v3 HTTP ${response.status} on ${endpointPath}`);
  }

  return (await response.json()) as T;
}

/**
 * Curated TMDB v3 Catalog (Real TMDB IDs, IMDB IDs, TMDB poster/backdrop paths,
 * YouTube official trailer keys, and TV seasons/episodes) used as immediate initial state
 * and fallback when VITE_TMDB_ACCESS_TOKEN is still the placeholder token.
 */
export const FALLBACK_TMDB_ITEMS: TmdbMediaItem[] = [
  {
    id: 'movie-693134',
    tmdbId: 693134,
    imdbId: 'tt15239678',
    mediaType: 'movie',
    title: 'Dune: Part Two',
    overview:
      'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.',
    releaseYear: 2024,
    voteAverage: 8.4,
    matchScore: 99,
    maturityRating: 'PG-13',
    runtimeDisplay: '2h 46m',
    genreIds: [878, 12, 28],
    genres: ['Sci-Fi', 'Adventure', 'Action'],
    posterPath: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    backdropPath: '/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
    posterUrl: getTmdbPosterUrl('/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', POSTER_COSMIC),
    backdropUrl: getTmdbBackdropUrl('/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'Way9Dexny3w',
    isKidsFriendly: true,
  },
  {
    id: 'movie-872585',
    tmdbId: 872585,
    imdbId: 'tt15398776',
    mediaType: 'movie',
    title: 'Oppenheimer',
    overview:
      'The story of J. Robert Oppenheimer’s role in the development of the atomic bomb during World War II and the geopolitical fallout that followed.',
    releaseYear: 2023,
    voteAverage: 8.3,
    matchScore: 98,
    maturityRating: 'R',
    runtimeDisplay: '3h 00m',
    genreIds: [18, 36],
    genres: ['Drama', 'History'],
    posterPath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdropPath: '/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
    posterUrl: getTmdbPosterUrl('/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', POSTER_HEIST),
    backdropUrl: getTmdbBackdropUrl('/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'uYPbbksJxIg',
    isKidsFriendly: false,
  },
  {
    id: 'tv-126308',
    tmdbId: 126308,
    imdbId: 'tt2788316',
    mediaType: 'tv',
    title: 'Shōgun',
    overview:
      'In Japan in the year 1600, at the dawn of a century-defining civil war, Lord Yoshii Toranaga is fighting for his life as his enemies on the Council of Regents unite against him.',
    releaseYear: 2024,
    voteAverage: 8.7,
    matchScore: 99,
    maturityRating: 'TV-MA',
    runtimeDisplay: '1 Season (10 Episodes)',
    genreIds: [18, 10768, 10759],
    genres: ['Drama', 'War & Politics', 'Action & Adventure'],
    posterPath: '/7O4iVfOMQmdCSxhOg1WnzG1AgYT.jpg',
    backdropPath: '/5zmiBoMzeeVdQ62no55JOJMY498.jpg',
    posterUrl: getTmdbPosterUrl('/7O4iVfOMQmdCSxhOg1WnzG1AgYT.jpg', POSTER_SHOGUNATE),
    backdropUrl: getTmdbBackdropUrl('/5zmiBoMzeeVdQ62no55JOJMY498.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'yAN5uspO_hk',
    numberOfSeasons: 1,
    seasons: [
      {
        season_number: 1,
        name: 'Season 1',
        episode_count: 6,
        episodes: [
          {
            id: 101,
            season_number: 1,
            episode_number: 1,
            name: 'Chapter One: Anjin',
            runtime: 70,
            overview: 'Destitute in Japan, English pilot John Blackthorne is brought before Lord Toranaga inside Osaka Castle.',
          },
          {
            id: 102,
            season_number: 1,
            episode_number: 2,
            name: 'Chapter Two: Servants of Two Masters',
            runtime: 60,
            overview: 'Blackthorne’s presence in Osaka stirs division among the Regents as an assassin strikes in the night.',
          },
          {
            id: 103,
            season_number: 1,
            episode_number: 3,
            name: 'Chapter Three: Tomorrow is Tomorrow',
            runtime: 56,
            overview: 'Toranaga orchestrates a daring escape from Osaka harbor under cover of darkness.',
          },
          {
            id: 104,
            season_number: 1,
            episode_number: 4,
            name: 'Chapter Four: The Eightfold Fence',
            runtime: 58,
            overview: 'Blackthorne trains Toranaga’s samurai regiment in western naval artillery tactics.',
          },
          {
            id: 105,
            season_number: 1,
            episode_number: 5,
            name: 'Chapter Five: Broken to the Fist',
            runtime: 62,
            overview: 'An unexpected earthquake in Ajiro tests loyalties across the warlord’s camp.',
          },
          {
            id: 106,
            season_number: 1,
            episode_number: 6,
            name: 'Chapter Six: Ladies of the Willow World',
            runtime: 57,
            overview: 'Lady Ochiba returns to Osaka to accelerate the Council’s impeachment against Toranaga.',
          },
        ],
      },
    ],
    isKidsFriendly: false,
  },
  {
    id: 'movie-447365',
    tmdbId: 447365,
    imdbId: 'tt6791350',
    mediaType: 'movie',
    title: 'Guardians of the Galaxy Vol. 3',
    overview:
      'Peter Quill, still reeling from the loss of Gamora, must rally his team around him to defend the universe along with protecting one of their own.',
    releaseYear: 2023,
    voteAverage: 8.1,
    matchScore: 97,
    maturityRating: 'PG-13',
    runtimeDisplay: '2h 30m',
    genreIds: [878, 12, 28],
    genres: ['Sci-Fi', 'Adventure', 'Action'],
    posterPath: '/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg',
    backdropPath: '/5YZbUmjbMa3ClvSW1Wj3D6XGolb.jpg',
    posterUrl: getTmdbPosterUrl('/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg', POSTER_COSMIC),
    backdropUrl: getTmdbBackdropUrl('/5YZbUmjbMa3ClvSW1Wj3D6XGolb.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'u3V5KDHRQvk',
    isKidsFriendly: true,
  },
  {
    id: 'tv-66732',
    tmdbId: 66732,
    imdbId: 'tt4574334',
    mediaType: 'tv',
    title: 'Stranger Things',
    overview:
      'When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces, and one strange little girl.',
    releaseYear: 2022,
    voteAverage: 8.6,
    matchScore: 98,
    maturityRating: 'TV-14',
    runtimeDisplay: '4 Seasons',
    genreIds: [18, 10765, 9648],
    genres: ['Drama', 'Sci-Fi & Fantasy', 'Mystery'],
    posterPath: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
    backdropPath: '/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
    posterUrl: getTmdbPosterUrl('/49WJfeN0moxb9IPfGn8AIqMGskD.jpg', POSTER_CHRONICLES),
    backdropUrl: getTmdbBackdropUrl('/56v2KjBlU4XaOv9rVYEQypROD7P.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'b9EkMc79ZSU',
    numberOfSeasons: 4,
    seasons: [
      {
        season_number: 1,
        name: 'Season 1',
        episode_count: 4,
        episodes: [
          {
            id: 201,
            season_number: 1,
            episode_number: 1,
            name: 'Chapter One: The Vanishing of Will Byers',
            runtime: 49,
            overview: 'On his way home from a friend’s house, young Will sees something terrifying near Hawkins National Lab.',
          },
          {
            id: 202,
            season_number: 1,
            episode_number: 2,
            name: 'Chapter Two: The Weirdo on Maple Street',
            runtime: 56,
            overview: 'Lucas, Mike and Dustin try to talk to the girl they found in the woods while Hopper questions an anxious Joyce.',
          },
          {
            id: 203,
            season_number: 1,
            episode_number: 3,
            name: 'Chapter Three: Holly, Jolly',
            runtime: 52,
            overview: 'An increasingly concerned Nancy looks for Barb and finds out what Jonathan has been up to.',
          },
          {
            id: 204,
            season_number: 1,
            episode_number: 4,
            name: 'Chapter Four: The Body',
            runtime: 51,
            overview: 'Refusing to believe Will is dead, Joyce tries to connect with her son through Christmas lights.',
          },
        ],
      },
      {
        season_number: 2,
        name: 'Season 2',
        episode_count: 3,
        episodes: [
          {
            id: 211,
            season_number: 2,
            episode_number: 1,
            name: 'Chapter One: MADMAX',
            runtime: 48,
            overview: 'As the town preps for Halloween, a high-scoring rival shakes things up at the arcade.',
          },
          {
            id: 212,
            season_number: 2,
            episode_number: 2,
            name: 'Chapter Two: Trick or Treat, Freak',
            runtime: 56,
            overview: 'After Will sees something terrible on trick-or-treat night, Mike wonders whether Eleven is still out there.',
          },
          {
            id: 213,
            season_number: 2,
            episode_number: 3,
            name: 'Chapter Three: The Pollywog',
            runtime: 51,
            overview: 'Dustin adopts a strange new pet, and Eleven grows increasingly impatient.',
          },
        ],
      },
    ],
    isKidsFriendly: true,
  },
  {
    id: 'movie-157336',
    tmdbId: 157336,
    imdbId: 'tt0816692',
    mediaType: 'movie',
    title: 'Interstellar',
    overview:
      'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.',
    releaseYear: 2014,
    voteAverage: 8.6,
    matchScore: 99,
    maturityRating: 'PG-13',
    runtimeDisplay: '2h 49m',
    genreIds: [12, 18, 878],
    genres: ['Adventure', 'Drama', 'Sci-Fi'],
    posterPath: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdropPath: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    posterUrl: getTmdbPosterUrl('/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', POSTER_COSMIC),
    backdropUrl: getTmdbBackdropUrl('/xJHokMbljvjADYdit5fK5VQsXEG.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'zSWdZVtXT7E',
    isKidsFriendly: true,
  },
  {
    id: 'movie-603692',
    tmdbId: 603692,
    imdbId: 'tt10366206',
    mediaType: 'movie',
    title: 'John Wick: Chapter 4',
    overview:
      'With the price on his head ever increasing, John Wick uncovers a path to defeating The High Table. But before he can earn his freedom, Wick must face off against a new enemy with powerful alliances across the globe.',
    releaseYear: 2023,
    voteAverage: 7.9,
    matchScore: 96,
    maturityRating: 'R',
    runtimeDisplay: '2h 49m',
    genreIds: [28, 53, 80],
    genres: ['Action', 'Thriller', 'Crime'],
    posterPath: '/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg',
    backdropPath: '/h8gHn0OzBoaefsYseUByqsmEDMY.jpg',
    posterUrl: getTmdbPosterUrl('/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg', POSTER_EXTRACTION),
    backdropUrl: getTmdbBackdropUrl('/h8gHn0OzBoaefsYseUByqsmEDMY.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'qEVUtrk8_B4',
    isKidsFriendly: false,
  },
  {
    id: 'tv-100088',
    tmdbId: 100088,
    imdbId: 'tt3581920',
    mediaType: 'tv',
    title: 'The Last of Us',
    overview:
      'Twenty years after modern civilization has been destroyed, Joel, a hardened survivor, is hired to smuggle Ellie, a 14-year-old girl, out of an oppressive quarantine zone.',
    releaseYear: 2023,
    voteAverage: 8.6,
    matchScore: 97,
    maturityRating: 'TV-MA',
    runtimeDisplay: '1 Season',
    genreIds: [18, 10765],
    genres: ['Drama', 'Sci-Fi & Fantasy'],
    posterPath: '/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg',
    backdropPath: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
    posterUrl: getTmdbPosterUrl('/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg', POSTER_SHOGUNATE),
    backdropUrl: getTmdbBackdropUrl('/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'uLtkt8BonwM',
    numberOfSeasons: 1,
    seasons: [
      {
        season_number: 1,
        name: 'Season 1',
        episode_count: 3,
        episodes: [
          {
            id: 301,
            season_number: 1,
            episode_number: 1,
            name: 'When You’re Lost in the Darkness',
            runtime: 81,
            overview: 'Twenty years after a fungal outbreak ravages the planet, survivors Joel and Tess are tasked with a mission.',
          },
          {
            id: 302,
            season_number: 1,
            episode_number: 2,
            name: 'Infected',
            runtime: 53,
            overview: 'After escaping the QZ, Joel and Tess clash over Ellie’s fate while navigating the ruins of Boston.',
          },
          {
            id: 303,
            season_number: 1,
            episode_number: 3,
            name: 'Long, Long Time',
            runtime: 75,
            overview: 'When a stranger approaches his compound, survivalist Bill forges an unlikely connection over two decades.',
          },
        ],
      },
    ],
    isKidsFriendly: false,
  },
  {
    id: 'movie-414906',
    tmdbId: 414906,
    imdbId: 'tt1877830',
    mediaType: 'movie',
    title: 'The Batman',
    overview:
      'In his second year of fighting crime, Batman uncovers corruption in Gotham City that connects to his own family while facing a serial killer known as the Riddler.',
    releaseYear: 2022,
    voteAverage: 7.8,
    matchScore: 95,
    maturityRating: 'PG-13',
    runtimeDisplay: '2h 56m',
    genreIds: [80, 9648, 53, 28],
    genres: ['Crime', 'Mystery', 'Thriller', 'Action'],
    posterPath: '/74xTEgt7R36Fpooo50r9T25onhq.jpg',
    backdropPath: '/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg',
    posterUrl: getTmdbPosterUrl('/74xTEgt7R36Fpooo50r9T25onhq.jpg', POSTER_HEIST),
    backdropUrl: getTmdbBackdropUrl('/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'mqqft2x_Aa4',
    isKidsFriendly: true,
  },
  {
    id: 'tv-94605',
    tmdbId: 94605,
    imdbId: 'tt11126994',
    mediaType: 'tv',
    title: 'Arcane',
    overview:
      'Amid the stark discord of twin cities Piltover and Zaun, two sisters fight on rival sides of a war between magic technologies and clashing convictions.',
    releaseYear: 2024,
    voteAverage: 8.8,
    matchScore: 98,
    maturityRating: 'TV-14',
    runtimeDisplay: '2 Seasons',
    genreIds: [16, 10765, 10759],
    genres: ['Animation', 'Sci-Fi & Fantasy', 'Action & Adventure'],
    posterPath: '/fqldf2t8ztc9aiwn3k6mlX3tvRT.jpg',
    backdropPath: '/rkB4LyZHo1NHXFEDHl9vSD9r1lI.jpg',
    posterUrl: getTmdbPosterUrl('/fqldf2t8ztc9aiwn3k6mlX3tvRT.jpg', POSTER_CHRONICLES),
    backdropUrl: getTmdbBackdropUrl('/rkB4LyZHo1NHXFEDHl9vSD9r1lI.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'fXmAurh012s',
    numberOfSeasons: 2,
    seasons: [
      {
        season_number: 1,
        name: 'Season 1',
        episode_count: 3,
        episodes: [
          {
            id: 401,
            season_number: 1,
            episode_number: 1,
            name: 'Welcome to the Playground',
            runtime: 43,
            overview: 'Orphaned sisters Vi and Powder bring trouble to Zaun’s underground streets after a heist in posh Piltover.',
          },
          {
            id: 402,
            season_number: 1,
            episode_number: 2,
            name: 'Some Mysteries Are Better Left Unsolved',
            runtime: 40,
            overview: 'Idealistic inventor Jayce defies the council’s warnings over arcane experimentation.',
          },
          {
            id: 403,
            season_number: 1,
            episode_number: 3,
            name: 'The Base Violence Necessary for Change',
            runtime: 44,
            overview: 'An epic showdown between old rivals results in a fateful moment for Zaun.',
          },
        ],
      },
      {
        season_number: 2,
        name: 'Season 2',
        episode_count: 3,
        episodes: [
          {
            id: 411,
            season_number: 2,
            episode_number: 1,
            name: 'Heavy Is the Crown',
            runtime: 42,
            overview: 'Piltover mourns its leaders while enforcers prepare a strike into the Undercity.',
          },
          {
            id: 412,
            season_number: 2,
            episode_number: 2,
            name: 'Watch It All Burn',
            runtime: 41,
            overview: 'Chem-barons clash for control of the lanes while Caitlyn leads a special task force.',
          },
          {
            id: 413,
            season_number: 2,
            episode_number: 3,
            name: 'Finally Got the Name Right',
            runtime: 43,
            overview: 'Deep inside the ancient conduits, long-buried secrets of the Arcane awaken.',
          },
        ],
      },
    ],
    isKidsFriendly: true,
  },
  {
    id: 'movie-762509',
    tmdbId: 762509,
    imdbId: 'tt10954600',
    mediaType: 'movie',
    title: 'A Quiet Place: Day One',
    overview:
      'As New York City is invaded by alien creatures who hunt by sound, a woman named Sam fights to survive with her cat in the sudden silence of Manhattan.',
    releaseYear: 2024,
    voteAverage: 7.2,
    matchScore: 93,
    maturityRating: 'PG-13',
    runtimeDisplay: '1h 39m',
    genreIds: [27, 878, 53],
    genres: ['Horror', 'Sci-Fi', 'Thriller'],
    posterPath: '/hU42CRk14JuPEdqZG3AWmagiPAP.jpg',
    backdropPath: '/2RVcJbWFmICRDsVxRI8F5xRmRsK.jpg',
    posterUrl: getTmdbPosterUrl('/hU42CRk14JuPEdqZG3AWmagiPAP.jpg', POSTER_CHRONICLES),
    backdropUrl: getTmdbBackdropUrl('/2RVcJbWFmICRDsVxRI8F5xRmRsK.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'YPY7J-flzE8',
    isKidsFriendly: false,
  },
  {
    id: 'movie-945961',
    tmdbId: 945961,
    imdbId: 'tt18412256',
    mediaType: 'movie',
    title: 'Alien: Romulus',
    overview:
      'While scavenging the deep ends of a derelict space station, a group of young space colonizers come face to face with the most terrifying life form in the universe.',
    releaseYear: 2024,
    voteAverage: 7.5,
    matchScore: 95,
    maturityRating: 'R',
    runtimeDisplay: '1h 59m',
    genreIds: [27, 878, 53],
    genres: ['Horror', 'Sci-Fi', 'Thriller'],
    posterPath: '/b33nnKl1GSFbao4l3fZDDqsMx0F.jpg',
    backdropPath: '/9SSEUrSqhljBMzRe4aBTh17rUaC.jpg',
    posterUrl: getTmdbPosterUrl('/b33nnKl1GSFbao4l3fZDDqsMx0F.jpg', POSTER_COSMIC),
    backdropUrl: getTmdbBackdropUrl('/9SSEUrSqhljBMzRe4aBTh17rUaC.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'OzY2r2JXsDM',
    isKidsFriendly: false,
  },
  {
    id: 'movie-546554',
    tmdbId: 546554,
    imdbId: 'tt8946378',
    mediaType: 'movie',
    title: 'Knives Out',
    overview:
      'When renowned crime novelist Harlan Thrombey is found dead at his estate just after his 85th birthday, the inquisitive and debonair Detective Benoit Blanc is mysteriously enlisted to investigate.',
    releaseYear: 2019,
    voteAverage: 7.9,
    matchScore: 96,
    maturityRating: 'PG-13',
    runtimeDisplay: '2h 10m',
    genreIds: [35, 80, 9648],
    genres: ['Comedy', 'Crime', 'Mystery'],
    posterPath: '/pThyQovXQrw2m0s9x82twj48Jq4.jpg',
    backdropPath: '/4HWAQu28e2yaWrtupFPGFkdNU7V.jpg',
    posterUrl: getTmdbPosterUrl('/pThyQovXQrw2m0s9x82twj48Jq4.jpg', POSTER_HEIST),
    backdropUrl: getTmdbBackdropUrl('/4HWAQu28e2yaWrtupFPGFkdNU7V.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'qGqiHJTsRkQ',
    isKidsFriendly: true,
  },
  {
    id: 'movie-27205',
    tmdbId: 27205,
    imdbId: 'tt1375666',
    mediaType: 'movie',
    title: 'Inception',
    overview:
      'Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets, is offered a chance to regain his old life as payment for a task considered to be impossible: "inception."',
    releaseYear: 2010,
    voteAverage: 8.4,
    matchScore: 99,
    maturityRating: 'PG-13',
    runtimeDisplay: '2h 28m',
    genreIds: [28, 878, 12],
    genres: ['Action', 'Sci-Fi', 'Adventure'],
    posterPath: '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    backdropPath: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
    posterUrl: getTmdbPosterUrl('/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg', POSTER_HEIST),
    backdropUrl: getTmdbBackdropUrl('/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'YoHD9XEInc0',
    isKidsFriendly: true,
  },
  {
    id: 'movie-533535',
    tmdbId: 533535,
    imdbId: 'tt6263850',
    mediaType: 'movie',
    title: 'Deadpool & Wolverine',
    overview:
      'A listless Wade Wilson toils away in civilian life with his days as the morally flexible mercenary, Deadpool, behind him. Attributes collide when the Time Variance Authority pulls him into a new mission.',
    releaseYear: 2024,
    voteAverage: 7.7,
    matchScore: 95,
    maturityRating: 'R',
    runtimeDisplay: '2h 08m',
    genreIds: [28, 35, 878],
    genres: ['Action', 'Comedy', 'Sci-Fi'],
    posterPath: '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    backdropPath: '/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg',
    posterUrl: getTmdbPosterUrl('/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg', POSTER_EXTRACTION),
    backdropUrl: getTmdbBackdropUrl('/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: '73_1biulkYk',
    isKidsFriendly: false,
  },
  {
    id: 'tv-95396',
    tmdbId: 95396,
    imdbId: 'tt11280740',
    mediaType: 'tv',
    title: 'Severance',
    overview:
      'Mark leads a team of office workers whose memories have been surgically divided between their work and personal lives. When a mysterious colleague appears outside of work, it begins a journey to discover the truth.',
    releaseYear: 2022,
    voteAverage: 8.5,
    matchScore: 98,
    maturityRating: 'TV-MA',
    runtimeDisplay: '2 Seasons',
    genreIds: [18, 9648, 10765],
    genres: ['Drama', 'Mystery', 'Sci-Fi & Fantasy'],
    posterPath: '/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg',
    backdropPath: '/hPea3Qy5Gd6z4kJLUruBbwAH8Rm.jpg',
    posterUrl: getTmdbPosterUrl('/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg', POSTER_CHRONICLES),
    backdropUrl: getTmdbBackdropUrl('/hPea3Qy5Gd6z4kJLUruBbwAH8Rm.jpg', HERO_BACKDROP_IMAGE),
    youtubeTrailerKey: 'xEQP4VVuyrY',
    numberOfSeasons: 2,
    seasons: [
      {
        season_number: 1,
        name: 'Season 1',
        episode_count: 3,
        episodes: [
          {
            id: 501,
            season_number: 1,
            episode_number: 1,
            name: 'Good News About Hell',
            runtime: 57,
            overview: 'Mark is promoted to lead Macrodata Refinement after Petey’s sudden departure.',
          },
          {
            id: 502,
            season_number: 1,
            episode_number: 2,
            name: 'Half Loop',
            runtime: 47,
            overview: 'The team trains new hire Helly on the severed floor while Outie Mark meets a former colleague.',
          },
          {
            id: 503,
            season_number: 1,
            episode_number: 3,
            name: 'In Perpetuity',
            runtime: 52,
            overview: 'Irving leads a visit to the Perpetuity Wing while Helly searches for a message to the outside.',
          },
        ],
      },
    ],
    isKidsFriendly: true,
  },
];

interface RawTmdbResult {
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
  runtime?: number;
  number_of_seasons?: number;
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
 * Maps a raw TMDB API v3 movie or TV item into our normalized TmdbMediaItem.
 */
export function mapRawTmdbToItem(
  raw: RawTmdbResult,
  defaultMediaType: MediaType = 'movie',
  idx = 0
): TmdbMediaItem {
  const mediaType: MediaType =
    raw.media_type === 'tv' || raw.media_type === 'movie'
      ? raw.media_type
      : raw.first_air_date && !raw.release_date
        ? 'tv'
        : defaultMediaType;

  const title = raw.title || raw.name || 'Untitled Title';
  const dateStr = raw.release_date || raw.first_air_date || '2024-01-01';
  const releaseYear = parseInt(dateStr.slice(0, 4), 10) || 2024;
  const voteAverage = Number(raw.vote_average || 7.8);
  const matchScore = Math.min(99, Math.max(84, Math.round(voteAverage * 10 + 10)));

  const genreIds =
    raw.genre_ids ||
    raw.genres?.map((g) => g.id) ||
    (mediaType === 'tv' ? [18, 10765] : [28, 878]);
  const genres = genreIds
    .map((gid) => TMDB_GENRE_MAP[gid])
    .filter(Boolean)
    .slice(0, 3);
  if (genres.length === 0) {
    genres.push(mediaType === 'tv' ? 'Drama' : 'Action');
  }

  const fallbackPosters = [
    POSTER_COSMIC,
    POSTER_EXTRACTION,
    POSTER_CHRONICLES,
    POSTER_SHOGUNATE,
    POSTER_HEIST,
  ];
  const fallbackPoster = fallbackPosters[idx % fallbackPosters.length];

  // Look up matching fallback item for known imdbId / trailer if available
  const knownFallback = FALLBACK_TMDB_ITEMS.find((f) => f.tmdbId === raw.id);
  const imdbId =
    raw.external_ids?.imdb_id ||
    knownFallback?.imdbId ||
    `tt${String(1000000 + raw.id).slice(0, 7)}`;

  const trailerVideo =
    raw.videos?.results?.find(
      (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
    ) || raw.videos?.results?.[0];
  const youtubeTrailerKey =
    trailerVideo?.key || knownFallback?.youtubeTrailerKey || 'Way9Dexny3w';

  const runtimeDisplay =
    mediaType === 'tv'
      ? raw.number_of_seasons
        ? `${raw.number_of_seasons} Season${raw.number_of_seasons > 1 ? 's' : ''}`
        : knownFallback?.runtimeDisplay || '1 Season'
      : raw.runtime
        ? `${Math.floor(raw.runtime / 60)}h ${raw.runtime % 60}m`
        : knownFallback?.runtimeDisplay || '2h 12m';

  const isKidsFriendly = !genreIds.includes(27) && !genreIds.includes(80);

  return {
    id: `${mediaType}-${raw.id}`,
    tmdbId: raw.id,
    imdbId,
    mediaType,
    title,
    overview:
      raw.overview ||
      'Stream the official trailer or switch between VidSrc and 2Embed servers using TMDB and IMDB identifiers.',
    releaseYear,
    voteAverage,
    matchScore,
    maturityRating: isKidsFriendly ? 'PG-13' : 'TV-MA',
    runtimeDisplay,
    genreIds,
    genres,
    posterPath: raw.poster_path || null,
    backdropPath: raw.backdrop_path || null,
    posterUrl: getTmdbPosterUrl(raw.poster_path, fallbackPoster),
    backdropUrl: getTmdbBackdropUrl(raw.backdrop_path, HERO_BACKDROP_IMAGE),
    youtubeTrailerKey,
    numberOfSeasons: raw.number_of_seasons || knownFallback?.numberOfSeasons || 1,
    seasons: knownFallback?.seasons,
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
  isLiveTmdbConnected: boolean;
}

/**
 * Fetches all 6 requested TMDB v3 catalog endpoints in parallel using
 * Authorization: Bearer authentication, falling back gracefully if
 * VITE_TMDB_ACCESS_TOKEN is not yet configured.
 */
export async function fetchAllTmdbCatalogRows(): Promise<TmdbCatalogSections> {
  try {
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
      .filter((r) => r.media_type !== 'person')
      .map((r, i) => mapRawTmdbToItem(r, 'movie', i));

    const popularMovies = (popularMoviesRes.results || []).map((r, i) =>
      mapRawTmdbToItem(r, 'movie', i)
    );

    const topRatedMovies = (topRatedMoviesRes.results || []).map((r, i) =>
      mapRawTmdbToItem(r, 'movie', i)
    );

    const popularTv = (popularTvRes.results || []).map((r, i) =>
      mapRawTmdbToItem(r, 'tv', i)
    );

    const actionSciFiMovies = (actionSciFiRes.results || []).map((r, i) =>
      mapRawTmdbToItem(r, 'movie', i)
    );

    const horrorMysteryMovies = (horrorMysteryRes.results || []).map((r, i) =>
      mapRawTmdbToItem(r, 'movie', i)
    );

    const seen = new Set<string>();
    const allItems: TmdbMediaItem[] = [];
    [
      ...trendingAllDay,
      ...popularMovies,
      ...topRatedMovies,
      ...popularTv,
      ...actionSciFiMovies,
      ...horrorMysteryMovies,
      ...FALLBACK_TMDB_ITEMS,
    ].forEach((item) => {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        allItems.push(item);
      }
    });

    return {
      trendingAllDay: trendingAllDay.length > 0 ? trendingAllDay : FALLBACK_TMDB_ITEMS.slice(0, 10),
      popularMovies:
        popularMovies.length > 0
          ? popularMovies
          : FALLBACK_TMDB_ITEMS.filter((i) => i.mediaType === 'movie'),
      topRatedMovies:
        topRatedMovies.length > 0
          ? topRatedMovies
          : FALLBACK_TMDB_ITEMS.filter((i) => i.mediaType === 'movie').slice().reverse(),
      popularTv:
        popularTv.length > 0
          ? popularTv
          : FALLBACK_TMDB_ITEMS.filter((i) => i.mediaType === 'tv'),
      actionSciFiMovies:
        actionSciFiMovies.length > 0
          ? actionSciFiMovies
          : FALLBACK_TMDB_ITEMS.filter(
              (i) => i.genreIds.includes(28) || i.genreIds.includes(878)
            ),
      horrorMysteryMovies:
        horrorMysteryMovies.length > 0
          ? horrorMysteryMovies
          : FALLBACK_TMDB_ITEMS.filter(
              (i) => i.genreIds.includes(27) || i.genreIds.includes(9648)
            ),
      allItems,
      isLiveTmdbConnected: true,
    };
  } catch {
    return {
      trendingAllDay: FALLBACK_TMDB_ITEMS.slice(0, 10),
      popularMovies: FALLBACK_TMDB_ITEMS.filter((i) => i.mediaType === 'movie'),
      topRatedMovies: FALLBACK_TMDB_ITEMS.filter((i) => i.mediaType === 'movie')
        .slice()
        .sort((a, b) => b.voteAverage - a.voteAverage),
      popularTv: FALLBACK_TMDB_ITEMS.filter((i) => i.mediaType === 'tv'),
      actionSciFiMovies: FALLBACK_TMDB_ITEMS.filter(
        (i) =>
          i.genreIds.includes(28) ||
          i.genreIds.includes(878) ||
          i.genreIds.includes(10759) ||
          i.genreIds.includes(10765)
      ),
      horrorMysteryMovies: FALLBACK_TMDB_ITEMS.filter(
        (i) => i.genreIds.includes(27) || i.genreIds.includes(9648)
      ),
      allItems: FALLBACK_TMDB_ITEMS,
      isLiveTmdbConnected: false,
    };
  }
}

/**
 * Live Multi-Search via TMDB v3 `/search/multi?query={query}` with local fallback
 */
export async function searchTmdbMulti(
  queryText: string,
  localItems: TmdbMediaItem[]
): Promise<TmdbMediaItem[]> {
  const cleanQuery = queryText.trim();
  if (!cleanQuery) return [];

  try {
    const res = await fetchFromTmdbApi<{ results: RawTmdbResult[] }>(
      `/search/multi?query=${encodeURIComponent(cleanQuery)}`
    );
    const liveMapped = (res.results || [])
      .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
      .map((r, i) => mapRawTmdbToItem(r, r.media_type === 'tv' ? 'tv' : 'movie', i));

    if (liveMapped.length > 0) {
      return liveMapped;
    }
  } catch {
    // Fallback to local filter below
  }

  const q = cleanQuery.toLowerCase();
  return localItems.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      String(item.tmdbId).includes(q) ||
      item.imdbId.toLowerCase().includes(q) ||
      item.genres.some((g) => g.toLowerCase().includes(q))
  );
}

/**
 * Fetches rich Movie or TV details via:
 * `/movie/{id}?append_to_response=external_ids,videos,similar` or
 * `/tv/{id}?append_to_response=external_ids,videos,similar`
 */
export async function fetchTmdbItemFullDetails(
  item: TmdbMediaItem
): Promise<TmdbMediaItem> {
  try {
    const endpoint =
      item.mediaType === 'tv'
        ? `/tv/${item.tmdbId}?append_to_response=external_ids,videos,similar`
        : `/movie/${item.tmdbId}?append_to_response=external_ids,videos,similar`;

    const raw = await fetchFromTmdbApi<RawTmdbResult>(endpoint);
    const enriched = mapRawTmdbToItem(raw, item.mediaType);

    const similarItems = (raw.similar?.results || [])
      .slice(0, 6)
      .map((s, idx) => mapRawTmdbToItem(s, item.mediaType, idx));

    return {
      ...item,
      ...enriched,
      imdbId: raw.external_ids?.imdb_id || item.imdbId,
      youtubeTrailerKey: enriched.youtubeTrailerKey || item.youtubeTrailerKey,
      similarItems: similarItems.length > 0 ? similarItems : item.similarItems,
    };
  } catch {
    return item;
  }
}

/**
 * Fetches TV Season episodes via `/tv/{id}/season/{seasonNumber}`
 */
export async function fetchTmdbTvSeasonEpisodes(
  tmdbId: number,
  seasonNumber: number,
  fallbackSeasons?: TmdbSeason[]
): Promise<TmdbEpisode[]> {
  try {
    const res = await fetchFromTmdbApi<{ episodes: TmdbEpisode[] }>(
      `/tv/${tmdbId}/season/${seasonNumber}`
    );
    if (res.episodes && res.episodes.length > 0) {
      return res.episodes;
    }
  } catch {
    // Fallback to built-in season episodes
  }

  const foundSeason = fallbackSeasons?.find((s) => s.season_number === seasonNumber);
  if (foundSeason && foundSeason.episodes.length > 0) {
    return foundSeason.episodes;
  }

  return [
    {
      id: seasonNumber * 100 + 1,
      season_number: seasonNumber,
      episode_number: 1,
      name: `Season ${seasonNumber} · Episode 1: Premiere`,
      runtime: 52,
      overview: 'Series premiere episode streamed via VidSrc or 2Embed using TMDB and IMDB IDs.',
    },
    {
      id: seasonNumber * 100 + 2,
      season_number: seasonNumber,
      episode_number: 2,
      name: `Season ${seasonNumber} · Episode 2: The Reckoning`,
      runtime: 49,
      overview: 'Tensions escalate as hidden alliances surface.',
    },
    {
      id: seasonNumber * 100 + 3,
      season_number: seasonNumber,
      episode_number: 3,
      name: `Season ${seasonNumber} · Episode 3: Crossroads`,
      runtime: 54,
      overview: 'A high-stakes confrontation changes the trajectory of the season.',
    },
  ];
}

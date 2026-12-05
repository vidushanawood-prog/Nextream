export interface EpisodeInfo {
  episodeNumber: number;
  title: string;
  duration: string;
  synopsis: string;
}

export interface SeasonInfo {
  seasonNumber: number;
  episodes: EpisodeInfo[];
}

export interface CatalogItem {
  id: string;
  title: string;
  mediaType: 'movie' | 'series';
  imdbId: string;
  tmdbId: string;
  year: number;
  rating: number;
  maturity: string;
  duration: string;
  genres: string[];
  posterUrl: string;
  backdropUrl: string;
  overview: string;
  defaultSeason?: number;
  defaultEpisode?: number;
  seasons?: SeasonInfo[];
  featuredTagline?: string;
  source?: 'curated' | 'yts';
}

export interface StreamEndpointSpec {
  id: string;
  label: string;
  provider: 'SE Player' | 'MultiEmbed DirectStream' | 'MultiEmbed Standard';
  targetType: 'movie' | 'episode';
  idSystem: 'IMDB' | 'TMDB';
  templateDisplay: string;
  sampleFallbackQuery: string;
  sampleImdbId?: string;
  sampleTmdbId?: string;
  sampleSeason?: number;
  sampleEpisode?: number;
  buildUrl: (params: {
    seHost: string;
    imdbId: string;
    tmdbId: string;
    season: number;
    episode: number;
  }) => string;
}

/**
 * All 12 requested embed player endpoints with their exact templates and default sample fallbacks.
 */
export const STREAM_ENDPOINTS: StreamEndpointSpec[] = [
  {
    id: 'se-movie-imdb',
    label: 'SE Player · Movie by IMDB ID',
    provider: 'SE Player',
    targetType: 'movie',
    idSystem: 'IMDB',
    templateDisplay: 'https://yourwebsite.com/se_player.php?video_id={imdbId}',
    sampleFallbackQuery: 'tt8385148',
    sampleImdbId: 'tt8385148',
    sampleTmdbId: '522931',
    buildUrl: ({ seHost, imdbId }) =>
      `https://${seHost}/se_player.php?video_id=${encodeURIComponent(imdbId || 'tt8385148')}`,
  },
  {
    id: 'se-movie-tmdb',
    label: 'SE Player · Movie by TMDB ID',
    provider: 'SE Player',
    targetType: 'movie',
    idSystem: 'TMDB',
    templateDisplay: 'https://yourwebsite.com/se_player.php?video_id={tmdbId}&tmdb=1',
    sampleFallbackQuery: '522931',
    sampleImdbId: 'tt8385148',
    sampleTmdbId: '522931',
    buildUrl: ({ seHost, tmdbId }) =>
      `https://${seHost}/se_player.php?video_id=${encodeURIComponent(tmdbId || '522931')}&tmdb=1`,
  },
  {
    id: 'se-episode-imdb',
    label: 'SE Player · Episode by IMDB ID',
    provider: 'SE Player',
    targetType: 'episode',
    idSystem: 'IMDB',
    templateDisplay: 'https://yourwebsite.com/se_player.php?video_id={imdbId}&s={season}&e={episode}',
    sampleFallbackQuery: 'tt2861424&s=5&e=5',
    sampleImdbId: 'tt2861424',
    sampleTmdbId: '60625',
    sampleSeason: 5,
    sampleEpisode: 5,
    buildUrl: ({ seHost, imdbId, season, episode }) =>
      `https://${seHost}/se_player.php?video_id=${encodeURIComponent(imdbId || 'tt2861424')}&s=${season || 5}&e=${episode || 5}`,
  },
  {
    id: 'se-episode-tmdb',
    label: 'SE Player · Episode by TMDB ID',
    provider: 'SE Player',
    targetType: 'episode',
    idSystem: 'TMDB',
    templateDisplay: 'https://yourwebsite.com/se_player.php?video_id={tmdbId}&tmdb=1&s={season}&e={episode}',
    sampleFallbackQuery: '60625&tmdb=1&s=5&e=5',
    sampleImdbId: 'tt2861424',
    sampleTmdbId: '60625',
    sampleSeason: 5,
    sampleEpisode: 5,
    buildUrl: ({ seHost, tmdbId, season, episode }) =>
      `https://${seHost}/se_player.php?video_id=${encodeURIComponent(tmdbId || '60625')}&tmdb=1&s=${season || 5}&e=${episode || 5}`,
  },
  {
    id: 'multiembed-direct-movie-imdb',
    label: 'MultiEmbed DirectStream · Movie by IMDB ID',
    provider: 'MultiEmbed DirectStream',
    targetType: 'movie',
    idSystem: 'IMDB',
    templateDisplay: 'https://multiembed.mov/directstream.php?video_id={imdbId}',
    sampleFallbackQuery: 'tt6791350',
    sampleImdbId: 'tt6791350',
    sampleTmdbId: '447365',
    buildUrl: ({ imdbId }) =>
      `https://multiembed.mov/directstream.php?video_id=${encodeURIComponent(imdbId || 'tt6791350')}`,
  },
  {
    id: 'multiembed-direct-movie-tmdb',
    label: 'MultiEmbed DirectStream · Movie by TMDB ID',
    provider: 'MultiEmbed DirectStream',
    targetType: 'movie',
    idSystem: 'TMDB',
    templateDisplay: 'https://multiembed.mov/directstream.php?video_id={tmdbId}&tmdb=1',
    sampleFallbackQuery: '447365&tmdb=1',
    sampleImdbId: 'tt6791350',
    sampleTmdbId: '447365',
    buildUrl: ({ tmdbId }) =>
      `https://multiembed.mov/directstream.php?video_id=${encodeURIComponent(tmdbId || '447365')}&tmdb=1`,
  },
  {
    id: 'multiembed-direct-episode-imdb',
    label: 'MultiEmbed DirectStream · Episode by IMDB ID',
    provider: 'MultiEmbed DirectStream',
    targetType: 'episode',
    idSystem: 'IMDB',
    templateDisplay: 'https://multiembed.mov/directstream.php?video_id={imdbId}&s={season}&e={episode}',
    sampleFallbackQuery: 'tt13157618&s=1&e=2',
    sampleImdbId: 'tt13157618',
    sampleTmdbId: '114472',
    sampleSeason: 1,
    sampleEpisode: 2,
    buildUrl: ({ imdbId, season, episode }) =>
      `https://multiembed.mov/directstream.php?video_id=${encodeURIComponent(imdbId || 'tt13157618')}&s=${season || 1}&e=${episode || 2}`,
  },
  {
    id: 'multiembed-direct-episode-tmdb',
    label: 'MultiEmbed DirectStream · Episode by TMDB ID',
    provider: 'MultiEmbed DirectStream',
    targetType: 'episode',
    idSystem: 'TMDB',
    templateDisplay: 'https://multiembed.mov/directstream.php?video_id={tmdbId}&tmdb=1&s={season}&e={episode}',
    sampleFallbackQuery: '114472&tmdb=1&s=1&e=2',
    sampleImdbId: 'tt13157618',
    sampleTmdbId: '114472',
    sampleSeason: 1,
    sampleEpisode: 2,
    buildUrl: ({ tmdbId, season, episode }) =>
      `https://multiembed.mov/directstream.php?video_id=${encodeURIComponent(tmdbId || '114472')}&tmdb=1&s=${season || 1}&e=${episode || 2}`,
  },
  {
    id: 'multiembed-std-movie-imdb',
    label: 'MultiEmbed Standard · Movie by IMDB ID',
    provider: 'MultiEmbed Standard',
    targetType: 'movie',
    idSystem: 'IMDB',
    templateDisplay: 'https://multiembed.mov/?video_id={imdbId}',
    sampleFallbackQuery: 'tt8385148',
    sampleImdbId: 'tt8385148',
    sampleTmdbId: '522931',
    buildUrl: ({ imdbId }) =>
      `https://multiembed.mov/?video_id=${encodeURIComponent(imdbId || 'tt8385148')}`,
  },
  {
    id: 'multiembed-std-movie-tmdb',
    label: 'MultiEmbed Standard · Movie by TMDB ID',
    provider: 'MultiEmbed Standard',
    targetType: 'movie',
    idSystem: 'TMDB',
    templateDisplay: 'https://multiembed.mov/?video_id={tmdbId}&tmdb=1',
    sampleFallbackQuery: '522931',
    sampleImdbId: 'tt8385148',
    sampleTmdbId: '522931',
    buildUrl: ({ tmdbId }) =>
      `https://multiembed.mov/?video_id=${encodeURIComponent(tmdbId || '522931')}&tmdb=1`,
  },
  {
    id: 'multiembed-std-episode-imdb',
    label: 'MultiEmbed Standard · Episode by IMDB ID',
    provider: 'MultiEmbed Standard',
    targetType: 'episode',
    idSystem: 'IMDB',
    templateDisplay: 'https://multiembed.mov/?video_id={imdbId}&s={season}&e={episode}',
    sampleFallbackQuery: 'tt13157618&s=1&e=2',
    sampleImdbId: 'tt13157618',
    sampleTmdbId: '114472',
    sampleSeason: 1,
    sampleEpisode: 2,
    buildUrl: ({ imdbId, season, episode }) =>
      `https://multiembed.mov/?video_id=${encodeURIComponent(imdbId || 'tt13157618')}&s=${season || 1}&e=${episode || 2}`,
  },
  {
    id: 'multiembed-std-episode-tmdb',
    label: 'MultiEmbed Standard · Episode by TMDB ID',
    provider: 'MultiEmbed Standard',
    targetType: 'episode',
    idSystem: 'TMDB',
    templateDisplay: 'https://multiembed.mov/?video_id={tmdbId}&tmdb=1&s={season}&e={episode}',
    sampleFallbackQuery: '114472&tmdb=1&s=1&e=2',
    sampleImdbId: 'tt13157618',
    sampleTmdbId: '114472',
    sampleSeason: 1,
    sampleEpisode: 2,
    buildUrl: ({ tmdbId, season, episode }) =>
      `https://multiembed.mov/?video_id=${encodeURIComponent(tmdbId || '114472')}&tmdb=1&s=${season || 1}&e=${episode || 2}`,
  },
];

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

/**
 * Rich built-in fallback catalog with real IMDB and TMDB IDs matching the requested
 * sample fallbacks as well as popular movies and TV series.
 */
export const FALLBACK_CATALOG: CatalogItem[] = [
  {
    id: 'movie-extraction-tt8385148',
    title: 'Extraction: Zero Hour',
    mediaType: 'movie',
    imdbId: 'tt8385148',
    tmdbId: '522931',
    year: 2020,
    rating: 8.4,
    maturity: 'TV-MA',
    duration: '1h 56m',
    genres: ['Action', 'Thriller'],
    posterUrl: POSTER_EXTRACTION,
    backdropUrl: HERO_BACKDROP_IMAGE,
    featuredTagline: 'A fearless black-market mercenary embarks on the deadliest extraction of his career.',
    overview:
      'Tasked with rescuing the kidnapped son of an international crime lord inside a locked-down city canyon, an elite mercenary faces rival syndicates and tactical squads at every corner.',
    source: 'curated',
  },
  {
    id: 'movie-gotg3-tt6791350',
    title: 'Guardians of the Deep Cosmos',
    mediaType: 'movie',
    imdbId: 'tt6791350',
    tmdbId: '447365',
    year: 2023,
    rating: 8.6,
    maturity: 'PG-13',
    duration: '2h 30m',
    genres: ['Sci-Fi', 'Adventure', 'Action'],
    posterUrl: POSTER_COSMIC,
    backdropUrl: HERO_BACKDROP_IMAGE,
    featuredTagline: 'One final mission across the burning rings of the outer galaxy.',
    overview:
      'Still reeling from a devastating loss, the crew rallies around their command vessel on a high-stakes mission to defend one of their own—a mission that could unravel the fleet if not completed.',
    source: 'curated',
  },
  {
    id: 'series-secret-invasion-tt13157618',
    title: 'Shadow Protocol: Infiltration',
    mediaType: 'series',
    imdbId: 'tt13157618',
    tmdbId: '114472',
    year: 2023,
    rating: 8.1,
    maturity: 'TV-14',
    duration: '1 Season',
    genres: ['Sci-Fi', 'Thriller', 'Drama'],
    posterUrl: POSTER_CHRONICLES,
    backdropUrl: HERO_BACKDROP_IMAGE,
    defaultSeason: 1,
    defaultEpisode: 2,
    overview:
      'When a clandestine faction of shapeshifting operatives infiltrates global intelligence networks for decades, a veteran spymaster uncovers a conspiracy reaching the highest corridors of power.',
    seasons: [
      {
        seasonNumber: 1,
        episodes: [
          {
            episodeNumber: 1,
            title: 'Resurrection Protocol',
            duration: '54m',
            synopsis: 'Intelligence veteran Nick returns to a fractured station as encrypted warnings surface in Moscow.',
          },
          {
            episodeNumber: 2,
            title: 'Promises & Deception',
            duration: '57m',
            synopsis: 'After the summit bombing, allegiances fracture and a hidden council convenes to accelerate Phase Two.',
          },
          {
            episodeNumber: 3,
            title: 'Betrayed Trust',
            duration: '46m',
            synopsis: 'A submarine intercept in the North Atlantic depends on decoding a sleeper agent transmission.',
          },
          {
            episodeNumber: 4,
            title: 'Beloved',
            duration: '39m',
            synopsis: 'A personal confrontation exposes an informant living inside the director’s inner household.',
          },
          {
            episodeNumber: 5,
            title: 'Harvest',
            duration: '42m',
            synopsis: 'Agents race to secure a classified vault in Finland before rogue commandos breach the perimeter.',
          },
          {
            episodeNumber: 6,
            title: 'Homeward',
            duration: '38m',
            synopsis: 'A final showdown inside the reactor compound determines the fate of the clandestine resistance.',
          },
        ],
      },
    ],
    source: 'curated',
  },
  {
    id: 'series-rick-morty-tt2861424',
    title: 'Multiverse Citadel Chronicles',
    mediaType: 'series',
    imdbId: 'tt2861424',
    tmdbId: '60625',
    year: 2021,
    rating: 9.1,
    maturity: 'TV-14',
    duration: '7 Seasons',
    genres: ['Sci-Fi', 'Animation', 'Comedy'],
    posterUrl: POSTER_CHRONICLES,
    backdropUrl: HERO_BACKDROP_IMAGE,
    defaultSeason: 5,
    defaultEpisode: 5,
    overview:
      'An eccentric genius scientist and his fretful grandson careen through interdimensional portals, paradoxical time loops, and cosmic citadels across infinite realities.',
    seasons: [
      {
        seasonNumber: 1,
        episodes: [
          { episodeNumber: 1, title: 'Pilot Portal', duration: '22m', synopsis: 'First dimensional excursion beyond the central finite curve.' },
          { episodeNumber: 2, title: 'Dream Within a Dream', duration: '22m', synopsis: 'Infiltrating layered subconsciousness to alter an algebra grade.' },
        ],
      },
      {
        seasonNumber: 5,
        episodes: [
          { episodeNumber: 1, title: 'Mort Dinner Rick Andre', duration: '23m', synopsis: 'An ocean nemesis disrupts an elaborate dinner party.' },
          { episodeNumber: 2, title: 'Mortyplicity', duration: '22m', synopsis: 'Decoy families multiply across the country in a cascade of clones.' },
          { episodeNumber: 3, title: 'A Rickconvenient Mort', duration: '22m', synopsis: 'An environmental superhero tour spirals out of control.' },
          { episodeNumber: 4, title: 'Rickdependence Spray', duration: '22m', synopsis: 'A laboratory experiment creates a subterranean threat.' },
          { episodeNumber: 5, title: 'Amortycan Grickfitti', duration: '22m', synopsis: 'A night joyriding the starship turns into an interdimensional debt collection.' },
          { episodeNumber: 6, title: 'Thanksploitation Spectacular', duration: '22m', synopsis: 'Ancient crypts beneath the Capitol hold a presidential pardon secret.' },
        ],
      },
    ],
    source: 'curated',
  },
  {
    id: 'movie-midnight-tunnel-tt7286456',
    title: 'Midnight Overdrive: Zurich',
    mediaType: 'movie',
    imdbId: 'tt7286456',
    tmdbId: '475557',
    year: 2022,
    rating: 8.3,
    maturity: 'R',
    duration: '2h 04m',
    genres: ['Crime', 'Thriller', 'Action'],
    posterUrl: POSTER_HEIST,
    backdropUrl: HERO_BACKDROP_IMAGE,
    overview:
      'A precision getaway driver in rain-soaked Zurich accepts one final bullion transfer through the Alpine tunnels, only to discover the vault manifest carries state secrets.',
    source: 'curated',
  },
  {
    id: 'series-shogun-tt2788316',
    title: 'Fortress of the Crimson Dawn',
    mediaType: 'series',
    imdbId: 'tt2788316',
    tmdbId: '126308',
    year: 2024,
    rating: 9.2,
    maturity: 'TV-MA',
    duration: '1 Season',
    genres: ['Drama', 'History', 'Adventure'],
    posterUrl: POSTER_SHOGUNATE,
    backdropUrl: HERO_BACKDROP_IMAGE,
    defaultSeason: 1,
    defaultEpisode: 1,
    overview:
      'Set in feudal Japan at the dawn of a century-defining civil war, Lord Toranaga fights for survival as rivals on the Council of Regents unite against his bamboo citadel.',
    seasons: [
      {
        seasonNumber: 1,
        episodes: [
          { episodeNumber: 1, title: 'Anjin', duration: '70m', synopsis: 'A mysterious European vessel washes ashore in a secluded fishing village.' },
          { episodeNumber: 2, title: 'Servants of Two Masters', duration: '61m', synopsis: 'Arrival in Osaka sparks an assassination attempt inside the castle walls.' },
          { episodeNumber: 3, title: 'Tomorrow is Tomorrow', duration: '56m', synopsis: 'A midnight convoy escapes the harbor under cover of fog and fire arrows.' },
          { episodeNumber: 4, title: 'The Eightfold Fence', duration: '58m', synopsis: 'Artillery training in the mountain valley triggers a political crisis.' },
        ],
      },
    ],
    source: 'curated',
  },
  {
    id: 'movie-dune-two-tt15239678',
    title: 'Dune: Arrakis Horizon',
    mediaType: 'movie',
    imdbId: 'tt15239678',
    tmdbId: '693134',
    year: 2024,
    rating: 8.8,
    maturity: 'PG-13',
    duration: '2h 46m',
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    posterUrl: POSTER_COSMIC,
    backdropUrl: HERO_BACKDROP_IMAGE,
    overview:
      'Uniting with the desert Fremen across the deep erg, a young duke wages a guerrilla campaign against the conspirators who destroyed his noble house.',
    source: 'curated',
  },
  {
    id: 'series-arcane-tt11126994',
    title: 'Undercity Chronicles',
    mediaType: 'series',
    imdbId: 'tt11126994',
    tmdbId: '94605',
    year: 2024,
    rating: 9.0,
    maturity: 'TV-14',
    duration: '2 Seasons',
    genres: ['Sci-Fi', 'Action', 'Animation'],
    posterUrl: POSTER_CHRONICLES,
    backdropUrl: HERO_BACKDROP_IMAGE,
    defaultSeason: 1,
    defaultEpisode: 1,
    overview:
      'Amid the escalating unrest between a gleaming utopian metropolis and its oppressed subterranean underbelly, two sisters find themselves on opposing sides of an arcane technology war.',
    seasons: [
      {
        seasonNumber: 1,
        episodes: [
          { episodeNumber: 1, title: 'Welcome to the Playground', duration: '43m', synopsis: 'A rooftop heist in the upper district goes wrong, awakening dormant forces.' },
          { episodeNumber: 2, title: 'Some Mysteries Are Better Left Unsolved', duration: '40m', synopsis: 'The council debates outlawing unstable hex-crystal experiments.' },
          { episodeNumber: 3, title: 'The Base Violence Necessary for Change', duration: '44m', synopsis: 'An explosive confrontation at the cannery changes the sisters forever.' },
        ],
      },
      {
        seasonNumber: 2,
        episodes: [
          { episodeNumber: 1, title: 'Heavy Is the Crown', duration: '42m', synopsis: 'Aftermath of the council chamber strike pushes the city to martial law.' },
          { episodeNumber: 2, title: 'Watch It All Burn', duration: '41m', synopsis: 'Factions in the lanes vie for control of the shimmer conduits.' },
        ],
      },
    ],
    source: 'curated',
  },
  {
    id: 'movie-john-wick-4-tt10366206',
    title: 'Syndicate Reckoning: Chapter IV',
    mediaType: 'movie',
    imdbId: 'tt10366206',
    tmdbId: '603692',
    year: 2023,
    rating: 8.2,
    maturity: 'R',
    duration: '2h 49m',
    genres: ['Action', 'Crime', 'Thriller'],
    posterUrl: POSTER_EXTRACTION,
    backdropUrl: HERO_BACKDROP_IMAGE,
    overview:
      'Uncovering a path to defeat the High Table through an ancient duel at sunrise in Paris, an excommunicado operative must survive bounty hunters from Osaka to Berlin.',
    source: 'curated',
  },
  {
    id: 'series-the-last-of-us-tt3581920',
    title: 'Outbreak Frontier',
    mediaType: 'series',
    imdbId: 'tt3581920',
    tmdbId: '100088',
    year: 2023,
    rating: 8.8,
    maturity: 'TV-MA',
    duration: '1 Season',
    genres: ['Drama', 'Sci-Fi', 'Thriller'],
    posterUrl: POSTER_SHOGUNATE,
    backdropUrl: HERO_BACKDROP_IMAGE,
    defaultSeason: 1,
    defaultEpisode: 1,
    overview:
      'Twenty years after modern civilization is decimated by a pandemic, a hardened survivor is hired to smuggle a fourteen-year-old girl out of an oppressive quarantine zone.',
    seasons: [
      {
        seasonNumber: 1,
        episodes: [
          { episodeNumber: 1, title: 'When You Are Lost in the Darkness', duration: '81m', synopsis: 'A smuggler in Boston accepts a desperate cross-country escort assignment.' },
          { episodeNumber: 2, title: 'Infected', duration: '53m', synopsis: 'Navigating flooded museum ruins reveals the true cost of the journey.' },
          { episodeNumber: 3, title: 'Long, Long Time', duration: '75m', synopsis: 'Two survivors build an isolated sanctuary over two decades.' },
        ],
      },
    ],
    source: 'curated',
  },
];

interface YtsMovieRaw {
  id: number;
  imdb_code: string;
  title: string;
  year: number;
  rating: number;
  runtime: number;
  genres?: string[];
  summary?: string;
  description_full?: string;
  medium_cover_image?: string;
  large_cover_image?: string;
  background_image_original?: string;
}

/**
 * Fetches popular movies from the public no-auth YTS API and merges them with the
 * curated fallback catalog so the catalog is always populated and resilient.
 */
export async function fetchPublicYtsCatalog(): Promise<{
  items: CatalogItem[];
  liveFetchedCount: number;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5500);
    const res = await fetch(
      'https://yts.mx/api/v2/list_movies.json?sort_by=download_count&limit=24',
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`YTS HTTP ${res.status}`);
    }

    const json = await res.json();
    const rawMovies: YtsMovieRaw[] = json?.data?.movies || [];

    const existingImdbSet = new Set(FALLBACK_CATALOG.map((item) => item.imdbId));
    const fallbackPosters = [
      POSTER_EXTRACTION,
      POSTER_COSMIC,
      POSTER_HEIST,
      POSTER_CHRONICLES,
      POSTER_SHOGUNATE,
    ];

    const mappedYts: CatalogItem[] = rawMovies
      .filter((m) => m.imdb_code && !existingImdbSet.has(m.imdb_code))
      .map((m, idx) => {
        const hours = Math.floor((m.runtime || 115) / 60);
        const mins = (m.runtime || 115) % 60;
        return {
          id: `yts-${m.id}-${m.imdb_code}`,
          title: m.title,
          mediaType: 'movie' as const,
          imdbId: m.imdb_code,
          tmdbId: String(m.id),
          year: m.year || 2022,
          rating: Number(m.rating || 7.8),
          maturity: 'PG-13',
          duration: hours > 0 ? `${hours}h ${mins}m` : `${m.runtime || 110}m`,
          genres: m.genres && m.genres.length > 0 ? m.genres.slice(0, 3) : ['Action', 'Drama'],
          posterUrl:
            m.large_cover_image ||
            m.medium_cover_image ||
            fallbackPosters[idx % fallbackPosters.length],
          backdropUrl: m.background_image_original || HERO_BACKDROP_IMAGE,
          overview:
            m.summary ||
            m.description_full ||
            'Stream this feature film directly via IMDB or TMDB identifier across SE Player and MultiEmbed servers.',
          source: 'yts' as const,
        };
      });

    return {
      items: [...FALLBACK_CATALOG, ...mappedYts],
      liveFetchedCount: mappedYts.length,
    };
  } catch {
    return {
      items: FALLBACK_CATALOG,
      liveFetchedCount: 0,
    };
  }
}

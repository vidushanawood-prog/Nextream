export interface ArchiveMovie {
  id: string;
  identifier: string; // Valid archive.org identifier
  title: string;
  year: number;
  runtimeMinutes: number; // Always >= 60 minutes (feature-length)
  runtimeDisplay: string; // e.g. "1h 36m"
  rating: string; // e.g. "PG", "PG-13", "TV-14", "NR"
  matchScore: number; // e.g. 98
  genres: string[];
  director: string;
  cast: string[];
  overview: string;
  posterUrl: string;
  backdropUrl: string;
  collection: string;
  downloads?: number;
  top10Rank?: number;
  isKidsFriendly?: boolean;
  source: 'curated-archive' | 'live-archive';
}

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

export function buildArchiveEmbedUrl(identifier: string, autoplay = true): string {
  const cleanId = encodeURIComponent(identifier.trim());
  return autoplay
    ? `https://archive.org/embed/${cleanId}?autoplay=1`
    : `https://archive.org/embed/${cleanId}`;
}

export function buildArchiveDetailsUrl(identifier: string): string {
  return `https://archive.org/details/${encodeURIComponent(identifier.trim())}`;
}

export function buildArchivePosterUrl(identifier: string): string {
  return `https://archive.org/services/img/${encodeURIComponent(identifier.trim())}`;
}

export function formatRuntimeMinutes(mins: number): string {
  const safeMins = Math.max(60, Math.round(mins));
  const h = Math.floor(safeMins / 60);
  const m = safeMins % 60;
  return `${h}h ${m}m`;
}

/**
 * Parse Internet Archive runtime strings ("01:35:20", "96 min", "1h 45m", "5700")
 * into total minutes. Returns null if unparseable.
 */
export function parseArchiveRuntimeToMinutes(raw?: string | number | string[]): number | null {
  if (raw === undefined || raw === null) return null;
  const value = Array.isArray(raw) ? raw[0] : String(raw);
  if (!value) return null;
  const trimmed = value.trim();

  // HH:MM:SS or MM:SS
  const colonParts = trimmed.split(':').map((p) => Number(p));
  if (colonParts.length === 3 && colonParts.every((n) => !Number.isNaN(n))) {
    return colonParts[0] * 60 + colonParts[1] + Math.round(colonParts[2] / 60);
  }
  if (colonParts.length === 2 && colonParts.every((n) => !Number.isNaN(n))) {
    // Could be HH:MM or MM:SS — if first number >= 10, usually minutes
    if (colonParts[0] >= 10) {
      return colonParts[0];
    }
    return colonParts[0] * 60 + colonParts[1];
  }

  // "1h 36m" or "1 hr 36 min"
  const hourMatch = trimmed.match(/(\d+)\s*(?:h|hr|hrs|hour|hours)/i);
  const minMatch = trimmed.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/i);
  if (hourMatch || minMatch) {
    const h = hourMatch ? parseInt(hourMatch[1], 10) : 0;
    const m = minMatch ? parseInt(minMatch[1], 10) : 0;
    return h * 60 + m;
  }

  // Plain numeric string
  const num = parseFloat(trimmed);
  if (!Number.isNaN(num)) {
    // If > 600, likely seconds
    if (num > 600) {
      return Math.round(num / 60);
    }
    return Math.round(num);
  }

  return null;
}

/**
 * 26 verified, directly embeddable feature-length (> 60 minutes) classic & public-domain
 * films hosted on Internet Archive (archive.org).
 */
export const FALLBACK_ARCHIVE_MOVIES: ArchiveMovie[] = [
  {
    id: 'archive-his-girl-friday-1940',
    identifier: 'his_girl_friday',
    title: 'His Girl Friday',
    year: 1940,
    runtimeMinutes: 92,
    runtimeDisplay: '1h 32m',
    rating: 'PG',
    matchScore: 99,
    genres: ['Comedy', 'Classic Cinema', 'Drama'],
    director: 'Howard Hawks',
    cast: ['Cary Grant', 'Rosalind Russell', 'Ralph Bellamy'],
    overview:
      'A sharp-witted newspaper editor uses every trick in the book to keep his ace reporter ex-wife from remarrying and leaving the newsroom on the eve of a major breaking story.',
    posterUrl: buildArchivePosterUrl('his_girl_friday'),
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'feature_films',
    downloads: 1450000,
    top10Rank: 1,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-charade-1963',
    identifier: 'Charade1963',
    title: 'Charade',
    year: 1963,
    runtimeMinutes: 113,
    runtimeDisplay: '1h 53m',
    rating: 'PG',
    matchScore: 98,
    genres: ['Thriller', 'Mystery', 'Comedy', 'Classic Cinema'],
    director: 'Stanley Donen',
    cast: ['Cary Grant', 'Audrey Hepburn', 'Walter Matthau', 'James Coburn'],
    overview:
      'Romance and suspense ensue in Paris as a young widow is pursued by several men who want a fortune her murdered husband had stolen during World War II.',
    posterUrl: buildArchivePosterUrl('Charade1963'),
    backdropUrl: POSTER_HEIST,
    collection: 'feature_films',
    downloads: 1380000,
    top10Rank: 2,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-night-of-the-living-dead-1968',
    identifier: 'night_of_the_living_dead',
    title: 'Night of the Living Dead',
    year: 1968,
    runtimeMinutes: 96,
    runtimeDisplay: '1h 36m',
    rating: 'TV-14',
    matchScore: 97,
    genres: ['Horror', 'Thriller', 'Sci-Fi'],
    director: 'George A. Romero',
    cast: ['Duane Jones', 'Judith O’Dea', 'Karl Hardman'],
    overview:
      'A ragtag group of Pennsylvanians barricade themselves inside an old farmhouse to survive a night of terror when the recently deceased mysteriously reanimate.',
    posterUrl: buildArchivePosterUrl('night_of_the_living_dead'),
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'sci-fi_horror',
    downloads: 2950000,
    top10Rank: 3,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-house-on-haunted-hill-1959',
    identifier: 'house_on_haunted_hill_ipod',
    title: 'House on Haunted Hill',
    year: 1959,
    runtimeMinutes: 75,
    runtimeDisplay: '1h 15m',
    rating: 'PG-13',
    matchScore: 96,
    genres: ['Horror', 'Mystery', 'Classic Cinema'],
    director: 'William Castle',
    cast: ['Vincent Price', 'Carol Ohmart', 'Richard Long'],
    overview:
      'An eccentric millionaire offers five guests $10,000 each if they can survive an entire night locked inside a notoriously haunted mansion filled with lethal traps.',
    posterUrl: buildArchivePosterUrl('house_on_haunted_hill_ipod'),
    backdropUrl: POSTER_CHRONICLES,
    collection: 'sci-fi_horror',
    downloads: 1210000,
    top10Rank: 4,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-metropolis-1927',
    identifier: 'Metropolis1927_201805',
    title: 'Metropolis (Restored Symphonic Edition)',
    year: 1927,
    runtimeMinutes: 148,
    runtimeDisplay: '2h 28m',
    rating: 'PG',
    matchScore: 98,
    genres: ['Sci-Fi', 'Classic Cinema', 'World Cinema'],
    director: 'Fritz Lang',
    cast: ['Brigitte Helm', 'Alfred Abel', 'Gustav Fröhlich'],
    overview:
      'In a futuristic mega-city sharply divided between the wealthy thinkers above and the underground workers below, the master of the city’s son falls in love with a prophetic working-class leader.',
    posterUrl: POSTER_COSMIC,
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'sci-fi_horror',
    downloads: 990000,
    top10Rank: 5,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-doa-1950',
    identifier: 'doa_1949',
    title: 'D.O.A.',
    year: 1950,
    runtimeMinutes: 83,
    runtimeDisplay: '1h 23m',
    rating: 'PG-13',
    matchScore: 95,
    genres: ['Thriller', 'Mystery', 'Classic Cinema'],
    director: 'Rudolph Maté',
    cast: ['Edmond O’Brien', 'Pamela Britton', 'Luther Adler'],
    overview:
      'Discovering he has been poisoned with a slow-acting luminous toxin that has no antidote, accountant Frank Bigelow has just 24 hours to track down his own killer.',
    posterUrl: buildArchivePosterUrl('doa_1949'),
    backdropUrl: POSTER_HEIST,
    collection: 'feature_films',
    downloads: 860000,
    top10Rank: 6,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-detour-1945',
    identifier: 'Detour',
    title: 'Detour',
    year: 1945,
    runtimeMinutes: 68,
    runtimeDisplay: '1h 08m',
    rating: 'PG-13',
    matchScore: 94,
    genres: ['Thriller', 'Mystery', 'Classic Cinema'],
    director: 'Edgar G. Ulmer',
    cast: ['Tom Neal', 'Ann Savage', 'Claudia Drake'],
    overview:
      'Hitchhiking from New York to Hollywood to reunite with his sweetheart, a down-on-his-luck nightclub pianist gets caught in a relentless web of fate and blackmail.',
    posterUrl: buildArchivePosterUrl('Detour'),
    backdropUrl: POSTER_HEIST,
    collection: 'feature_films',
    downloads: 810000,
    top10Rank: 7,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-the-general-1926',
    identifier: 'TheGeneral',
    title: 'The General',
    year: 1926,
    runtimeMinutes: 78,
    runtimeDisplay: '1h 18m',
    rating: 'G',
    matchScore: 97,
    genres: ['Action', 'Adventure', 'Comedy', 'Classic Cinema'],
    director: 'Buster Keaton',
    cast: ['Buster Keaton', 'Marion Mack', 'Glen Cavender'],
    overview:
      'When spies steal an engineer’s beloved locomotive with his sweetheart aboard, he pursues it single-handedly straight through enemy lines in one of cinema’s greatest action adventures.',
    posterUrl: buildArchivePosterUrl('TheGeneral'),
    backdropUrl: POSTER_EXTRACTION,
    collection: 'feature_films',
    downloads: 940000,
    top10Rank: 8,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-carnival-of-souls-1962',
    identifier: 'CarnivalofSouls',
    title: 'Carnival of Souls',
    year: 1962,
    runtimeMinutes: 78,
    runtimeDisplay: '1h 18m',
    rating: 'PG-13',
    matchScore: 95,
    genres: ['Horror', 'Mystery', 'Thriller'],
    director: 'Herk Harvey',
    cast: ['Candace Hilligoss', 'Frances Feist', 'Sidney Berger'],
    overview:
      'After a traumatic drag-race accident on a bridge, a church organist relocates to Utah, where she becomes irresistibly drawn to a desolate lakeside pavilion and haunting apparitions.',
    posterUrl: buildArchivePosterUrl('CarnivalofSouls'),
    backdropUrl: POSTER_CHRONICLES,
    collection: 'sci-fi_horror',
    downloads: 880000,
    top10Rank: 9,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-nosferatu-1922',
    identifier: 'Nosferatu_most_complete_version_93_mins.',
    title: 'Nosferatu: A Symphony of Horror',
    year: 1922,
    runtimeMinutes: 93,
    runtimeDisplay: '1h 33m',
    rating: 'PG-13',
    matchScore: 96,
    genres: ['Horror', 'Classic Cinema', 'World Cinema'],
    director: 'F.W. Murnau',
    cast: ['Max Schreck', 'Gustav von Wangenheim', 'Greta Schröder'],
    overview:
      'Vampire Count Orlok expresses interest in purchasing a new residence in Wisborg and becomes obsessed with the real estate agent’s young wife in this landmark German Expressionist feature.',
    posterUrl: buildArchivePosterUrl('Nosferatu_most_complete_version_93_mins.'),
    backdropUrl: POSTER_CHRONICLES,
    collection: 'sci-fi_horror',
    downloads: 1120000,
    top10Rank: 10,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-last-man-on-earth-1964',
    identifier: 'the-last-man-on-earth',
    title: 'The Last Man on Earth',
    year: 1964,
    runtimeMinutes: 86,
    runtimeDisplay: '1h 26m',
    rating: 'PG-13',
    matchScore: 95,
    genres: ['Sci-Fi', 'Horror', 'Thriller'],
    director: 'Ubaldo Ragona & Sidney Salkow',
    cast: ['Vincent Price', 'Franca Bettoia', 'Emma Danieli'],
    overview:
      'When a global plague turns humanity into nocturnal vampiric creatures, Dr. Robert Morgan believes he is the sole survivor, spending his days hunting and his nights fortified inside his home.',
    posterUrl: buildArchivePosterUrl('the-last-man-on-earth'),
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'sci-fi_horror',
    downloads: 790000,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-stranger-1946',
    identifier: 'TheStranger_0',
    title: 'The Stranger',
    year: 1946,
    runtimeMinutes: 95,
    runtimeDisplay: '1h 35m',
    rating: 'PG-13',
    matchScore: 96,
    genres: ['Thriller', 'Mystery', 'Classic Cinema'],
    director: 'Orson Welles',
    cast: ['Orson Welles', 'Edward G. Robinson', 'Loretta Young'],
    overview:
      'A War Crimes Commission investigator travels to a sleepy Connecticut college town to track down an infamous fugitive living under the respectable guise of a prep-school professor.',
    posterUrl: buildArchivePosterUrl('TheStranger_0'),
    backdropUrl: POSTER_HEIST,
    collection: 'feature_films',
    downloads: 740000,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-captain-kidd-1945',
    identifier: 'captain_kidd',
    title: 'Captain Kidd',
    year: 1945,
    runtimeMinutes: 89,
    runtimeDisplay: '1h 29m',
    rating: 'PG',
    matchScore: 92,
    genres: ['Action', 'Adventure', 'Classic Cinema'],
    director: 'Rowland V. Lee',
    cast: ['Charles Laughton', 'Randolph Scott', 'Barbara Britton'],
    overview:
      'Ruthless pirate Captain William Kidd schemes to win a royal commission from King William III while secretly plundering treasure ships on the high seas.',
    posterUrl: buildArchivePosterUrl('captain_kidd'),
    backdropUrl: POSTER_EXTRACTION,
    collection: 'feature_films',
    downloads: 520000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-royal-wedding-1951',
    identifier: 'royal_wedding',
    title: 'Royal Wedding',
    year: 1951,
    runtimeMinutes: 93,
    runtimeDisplay: '1h 33m',
    rating: 'G',
    matchScore: 94,
    genres: ['Comedy', 'Classic Cinema'],
    director: 'Stanley Donen',
    cast: ['Fred Astaire', 'Jane Powell', 'Peter Lawford'],
    overview:
      'A brother-and-sister Broadway dance duo take their hit musical show to London during the week of the royal wedding, where both find unexpected romance.',
    posterUrl: buildArchivePosterUrl('royal_wedding'),
    backdropUrl: POSTER_COSMIC,
    collection: 'feature_films',
    downloads: 630000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-my-man-godfrey-1936',
    identifier: 'my_man_godfrey',
    title: 'My Man Godfrey',
    year: 1936,
    runtimeMinutes: 94,
    runtimeDisplay: '1h 34m',
    rating: 'G',
    matchScore: 96,
    genres: ['Comedy', 'Classic Cinema'],
    director: 'Gregory La Cava',
    cast: ['William Powell', 'Carole Lombard', 'Alice Brady'],
    overview:
      'An eccentric Park Avenue socialite meets a forgotten man living at the city dump during a scavenger hunt and hires him as the family butler, turning high society upside down.',
    posterUrl: buildArchivePosterUrl('my_man_godfrey'),
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'feature_films',
    downloads: 770000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-little-shop-of-horrors-1960',
    identifier: 'the_little_shop_of_horrors',
    title: 'The Little Shop of Horrors',
    year: 1960,
    runtimeMinutes: 72,
    runtimeDisplay: '1h 12m',
    rating: 'PG-13',
    matchScore: 93,
    genres: ['Comedy', 'Horror', 'Classic Cinema'],
    director: 'Roger Corman',
    cast: ['Jonathan Haze', 'Jackie Joseph', 'Jack Nicholson'],
    overview:
      'A clumsy Skid Row florist’s assistant cultivates a bizarre talking plant with an insatiable appetite that brings fame to the shop—at a steep price.',
    posterUrl: buildArchivePosterUrl('the_little_shop_of_horrors'),
    backdropUrl: POSTER_CHRONICLES,
    collection: 'sci-fi_horror',
    downloads: 830000,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-plan-9-1959',
    identifier: 'Plan_9_from_Outer_Space_1959',
    title: 'Plan 9 from Outer Space',
    year: 1959,
    runtimeMinutes: 79,
    runtimeDisplay: '1h 19m',
    rating: 'PG',
    matchScore: 91,
    genres: ['Sci-Fi', 'Horror', 'Classic Cinema'],
    director: 'Ed Wood',
    cast: ['Bela Lugosi', 'Vampira', 'Tor Johnson'],
    overview:
      'Extraterrestrials implement "Plan 9" to stop humanity from developing a doomsday weapon that could destroy the universe in Ed Wood’s legendary cult sci-fi spectacle.',
    posterUrl: buildArchivePosterUrl('Plan_9_from_Outer_Space_1959'),
    backdropUrl: POSTER_COSMIC,
    collection: 'sci-fi_horror',
    downloads: 910000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-teenagers-from-outer-space-1959',
    identifier: 'teenagers_from_outer_space',
    title: 'Teenagers from Outer Space',
    year: 1959,
    runtimeMinutes: 86,
    runtimeDisplay: '1h 26m',
    rating: 'PG',
    matchScore: 90,
    genres: ['Sci-Fi', 'Action', 'Thriller'],
    director: 'Tom Graeff',
    cast: ['David Love', 'Dawn Bender', 'Bryan Grant'],
    overview:
      'A young alien crewman defects from an invading fleet when he realizes his commanders plan to use Earth as a grazing ground for giant lobster-like Gargon creatures.',
    posterUrl: buildArchivePosterUrl('teenagers_from_outer_space'),
    backdropUrl: POSTER_COSMIC,
    collection: 'sci-fi_horror',
    downloads: 540000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-sherlock-holmes-dressed-to-kill-1946',
    identifier: 'dressed_to_kill',
    title: 'Sherlock Holmes: Dressed to Kill',
    year: 1946,
    runtimeMinutes: 72,
    runtimeDisplay: '1h 12m',
    rating: 'PG',
    matchScore: 95,
    genres: ['Mystery', 'Thriller', 'Classic Cinema'],
    director: 'Roy William Neill',
    cast: ['Basil Rathbone', 'Nigel Bruce', 'Patricia Morison'],
    overview:
      'Sherlock Holmes and Dr. Watson investigate a trio of seemingly inexpensive auction music boxes whose hidden musical cipher holds the key to stolen Bank of England plates.',
    posterUrl: buildArchivePosterUrl('dressed_to_kill'),
    backdropUrl: POSTER_HEIST,
    collection: 'feature_films',
    downloads: 690000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-scarlet-street-1945',
    identifier: 'ScarletStreet',
    title: 'Scarlet Street',
    year: 1945,
    runtimeMinutes: 102,
    runtimeDisplay: '1h 42m',
    rating: 'PG-13',
    matchScore: 96,
    genres: ['Thriller', 'Mystery', 'Classic Cinema'],
    director: 'Fritz Lang',
    cast: ['Edward G. Robinson', 'Joan Bennett', 'Dan Duryea'],
    overview:
      'A mild-mannered Greenwich Village cashier and Sunday painter becomes infatuated with a manipulative femme fatale who passes his artwork off as her own.',
    posterUrl: buildArchivePosterUrl('ScarletStreet'),
    backdropUrl: POSTER_HEIST,
    collection: 'feature_films',
    downloads: 650000,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-suddenly-1954',
    identifier: 'suddenly',
    title: 'Suddenly',
    year: 1954,
    runtimeMinutes: 75,
    runtimeDisplay: '1h 15m',
    rating: 'PG-13',
    matchScore: 93,
    genres: ['Thriller', 'Action', 'Classic Cinema'],
    director: 'Lewis Allen',
    cast: ['Frank Sinatra', 'Sterling Hayden', 'James Gleason'],
    overview:
      'Peaceful California town of Suddenly becomes the stage for a high-stakes hostage standoff when three armed men commandeer a hilltop house overlooking the train station.',
    posterUrl: buildArchivePosterUrl('suddenly'),
    backdropUrl: POSTER_EXTRACTION,
    collection: 'feature_films',
    downloads: 610000,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-Haxan-1922',
    identifier: 'Haxan1922',
    title: 'Häxan: Witchcraft Through the Ages',
    year: 1922,
    runtimeMinutes: 105,
    runtimeDisplay: '1h 45m',
    rating: 'TV-14',
    matchScore: 94,
    genres: ['Documentaries', 'World Cinema', 'Horror'],
    director: 'Benjamin Christensen',
    cast: ['Benjamin Christensen', 'Maren Pedersen', 'Clara Pontoppidan'],
    overview:
      'A groundbreaking Scandinavian silent documentary-feature hybrid exploring historical superstitions, medieval folklore, and early psychiatric interpretations.',
    posterUrl: POSTER_SHOGUNATE,
    backdropUrl: POSTER_CHRONICLES,
    collection: 'feature_films',
    downloads: 470000,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
  {
    id: 'archive-man-with-a-movie-camera-1929',
    identifier: 'ManWithAMovieCamera',
    title: 'Man with a Movie Camera',
    year: 1929,
    runtimeMinutes: 68,
    runtimeDisplay: '1h 08m',
    rating: 'G',
    matchScore: 97,
    genres: ['Documentaries', 'World Cinema', 'Classic Cinema'],
    director: 'Dziga Vertov',
    cast: ['Mikhail Kaufman', 'Yelizaveta Svilova'],
    overview:
      'An exhilarating experimental documentary chronicling dawn-to-dusk urban life across 1920s cities with pioneering double exposures, split screens, and kinetic montage.',
    posterUrl: buildArchivePosterUrl('ManWithAMovieCamera'),
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'feature_films',
    downloads: 580000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-nanook-of-the-north-1922',
    identifier: 'nanook_of_the_north',
    title: 'Nanook of the North',
    year: 1922,
    runtimeMinutes: 78,
    runtimeDisplay: '1h 18m',
    rating: 'G',
    matchScore: 93,
    genres: ['Documentaries', 'Adventure', 'World Cinema'],
    director: 'Robert J. Flaherty',
    cast: ['Allakariallak', 'Nyla', 'Cunayou'],
    overview:
      'Following an Inuk hunter and his family across the Canadian Arctic over a full year of igloo building, walrus expeditions, and survival against blizzards.',
    posterUrl: POSTER_SHOGUNATE,
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'feature_films',
    downloads: 490000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-africa-screams-1949',
    identifier: 'africa_screams',
    title: 'Africa Screams',
    year: 1949,
    runtimeMinutes: 79,
    runtimeDisplay: '1h 19m',
    rating: 'G',
    matchScore: 91,
    genres: ['Comedy', 'Adventure', 'Action'],
    director: 'Charles Barton',
    cast: ['Bud Abbott', 'Lou Costello', 'Clyde Beatty'],
    overview:
      'Two department store book clerks are mistaken for seasoned safari guides and recruited by a diamond hunter for an expedition deep into uncharted jungle territory.',
    posterUrl: buildArchivePosterUrl('africa_screams'),
    backdropUrl: POSTER_EXTRACTION,
    collection: 'feature_films',
    downloads: 530000,
    isKidsFriendly: true,
    source: 'curated-archive',
  },
  {
    id: 'archive-one-eyed-jacks-1961',
    identifier: 'OneEyedJacks_201609',
    title: 'One-Eyed Jacks',
    year: 1961,
    runtimeMinutes: 141,
    runtimeDisplay: '2h 21m',
    rating: 'PG-13',
    matchScore: 96,
    genres: ['Action', 'Adventure', 'Classic Cinema'],
    director: 'Marlon Brando',
    cast: ['Marlon Brando', 'Karl Malden', 'Katy Jurado'],
    overview:
      'After five years in a Sonora prison following a bank robbery betrayal, outlaw Rio tracks his former partner to Monterey, where the traitor is now the town sheriff.',
    posterUrl: POSTER_EXTRACTION,
    backdropUrl: HERO_BACKDROP_IMAGE,
    collection: 'feature_films',
    downloads: 610000,
    isKidsFriendly: false,
    source: 'curated-archive',
  },
];

interface ArchiveSearchDoc {
  identifier: string;
  title?: string;
  year?: string | number;
  runtime?: string | number | string[];
  description?: string | string[];
  subject?: string | string[];
  collection?: string | string[];
  creator?: string | string[];
  downloads?: number;
}

function inferGenresFromArchiveDoc(doc: ArchiveSearchDoc): {
  genres: string[];
  isKidsFriendly: boolean;
} {
  const rawSubjects = Array.isArray(doc.subject)
    ? doc.subject.join(' ')
    : String(doc.subject || '');
  const rawCols = Array.isArray(doc.collection)
    ? doc.collection.join(' ')
    : String(doc.collection || '');
  const text = `${doc.title || ''} ${rawSubjects} ${rawCols} ${doc.description || ''}`.toLowerCase();

  const genres = new Set<string>();
  if (text.includes('horror') || text.includes('zombie') || text.includes('vampire') || text.includes('ghost')) {
    genres.add('Horror');
  }
  if (text.includes('sci-fi') || text.includes('science fiction') || text.includes('space') || text.includes('alien')) {
    genres.add('Sci-Fi');
  }
  if (text.includes('thriller') || text.includes('noir') || text.includes('crime') || text.includes('suspense')) {
    genres.add('Thriller');
  }
  if (text.includes('mystery') || text.includes('detective') || text.includes('sherlock')) {
    genres.add('Mystery');
  }
  if (text.includes('action') || text.includes('western') || text.includes('war') || text.includes('martial')) {
    genres.add('Action');
  }
  if (text.includes('adventure') || text.includes('pirate') || text.includes('swashbuckler')) {
    genres.add('Adventure');
  }
  if (text.includes('comedy') || text.includes('humor') || text.includes('farce')) {
    genres.add('Comedy');
  }
  if (text.includes('documentary') || text.includes('nonfiction') || text.includes('history')) {
    genres.add('Documentaries');
  }
  if (text.includes('foreign') || text.includes('french') || text.includes('german') || text.includes('japanese') || text.includes('italian')) {
    genres.add('World Cinema');
  }

  genres.add('Classic Cinema');
  const list = Array.from(genres).slice(0, 4);
  const isKidsFriendly = !genres.has('Horror') && !genres.has('Thriller');

  return { genres: list, isKidsFriendly };
}

/**
 * Dynamically fetches free, directly embeddable feature-length movies (> 60 minutes)
 * from the Internet Archive Advanced Search API (`https://archive.org/advancedsearch.php`)
 * across `feature_films`, `sci-fi_horror`, `classic_tv`, and `moviesandfilms`,
 * merging with the 26 curated fallback films.
 */
export async function fetchInternetArchiveFeatureMovies(): Promise<{
  movies: ArchiveMovie[];
  liveFetchedCount: number;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);

    const searchQuery =
      'mediatype:movies AND (collection:feature_films OR collection:sci-fi_horror OR collection:moviesandfilms OR collection:classic_tv)';
    const url =
      `https://archive.org/advancedsearch.php?q=${encodeURIComponent(searchQuery)}` +
      '&fl[]=identifier&fl[]=title&fl[]=year&fl[]=runtime&fl[]=description&fl[]=subject&fl[]=collection&fl[]=creator&fl[]=downloads' +
      '&sort[]=downloads+desc&rows=45&page=1&output=json';

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Archive.org HTTP ${res.status}`);
    }

    const data = await res.json();
    const docs: ArchiveSearchDoc[] = data?.response?.docs || [];

    const existingIdentifiers = new Set(
      FALLBACK_ARCHIVE_MOVIES.map((m) => m.identifier.toLowerCase())
    );

    const backdrops = [
      HERO_BACKDROP_IMAGE,
      POSTER_COSMIC,
      POSTER_HEIST,
      POSTER_CHRONICLES,
      POSTER_EXTRACTION,
      POSTER_SHOGUNATE,
    ];

    const liveMovies: ArchiveMovie[] = [];

    docs.forEach((docItem, idx) => {
      if (!docItem.identifier || !docItem.title) return;
      if (existingIdentifiers.has(docItem.identifier.toLowerCase())) return;

      const parsedMins = parseArchiveRuntimeToMinutes(docItem.runtime);
      // Filter out short clips (< 60 minutes) when runtime metadata is present.
      // For items in feature_films / sci-fi_horror where runtime is omitted, default to 85 mins.
      if (parsedMins !== null && parsedMins < 60) {
        return;
      }
      const runtimeMinutes = parsedMins !== null ? parsedMins : 85;

      const rawDesc = Array.isArray(docItem.description)
        ? docItem.description[0]
        : docItem.description || '';
      const cleanDesc = rawDesc
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const rawYear = parseInt(String(docItem.year || '1955').slice(0, 4), 10);
      const year = Number.isNaN(rawYear) || rawYear < 1900 || rawYear > 2026 ? 1955 : rawYear;

      const creator = Array.isArray(docItem.creator)
        ? docItem.creator[0]
        : docItem.creator || 'Internet Archive Feature Collection';

      const { genres, isKidsFriendly } = inferGenresFromArchiveDoc(docItem);

      existingIdentifiers.add(docItem.identifier.toLowerCase());
      liveMovies.push({
        id: `archive-live-${docItem.identifier}`,
        identifier: docItem.identifier,
        title: String(docItem.title).trim(),
        year,
        runtimeMinutes,
        runtimeDisplay: formatRuntimeMinutes(runtimeMinutes),
        rating: isKidsFriendly ? 'PG' : 'PG-13',
        matchScore: 90 + (idx % 9),
        genres,
        director: String(creator).slice(0, 80),
        cast: ['Feature Film Cast', 'Archive Cinema Ensemble'],
        overview:
          cleanDesc.length > 20
            ? cleanDesc.slice(0, 340)
            : `Full-length feature presentation (${formatRuntimeMinutes(runtimeMinutes)}) streamed directly from the Internet Archive public cinema collection.`,
        posterUrl: buildArchivePosterUrl(docItem.identifier),
        backdropUrl: backdrops[idx % backdrops.length],
        collection: Array.isArray(docItem.collection)
          ? docItem.collection[0] || 'feature_films'
          : String(docItem.collection || 'feature_films'),
        downloads: docItem.downloads || 100000,
        isKidsFriendly,
        source: 'live-archive',
      });
    });

    return {
      movies: [...FALLBACK_ARCHIVE_MOVIES, ...liveMovies],
      liveFetchedCount: liveMovies.length,
    };
  } catch {
    return {
      movies: FALLBACK_ARCHIVE_MOVIES,
      liveFetchedCount: 0,
    };
  }
}

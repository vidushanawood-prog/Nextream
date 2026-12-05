/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Play,
  Plus,
  Check,
  Search,
  LogOut,
  Info,
  ThumbsUp,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Lock,
  Clock,
  Users,
  Sparkles,
  Film,
  RotateCcw,
} from 'lucide-react';
import {
  auth,
  db,
  onAuthStateChanged,
  getSavedLocalSession,
  mapFirebaseUser,
  signOutAccount,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  handleFirestoreError,
  OperationType,
  type AppUserProfile,
} from './firebase';
import {
  FALLBACK_ARCHIVE_MOVIES,
  HERO_BACKDROP_IMAGE,
  fetchInternetArchiveFeatureMovies,
  type ArchiveMovie,
} from './data/catalog';
import { ResilientPoster } from './components/ResilientPoster';
import { AuthModal } from './components/AuthModal';
import { StreamPlayerModal } from './components/StreamPlayerModal';
import { MoreInfoModal } from './components/MoreInfoModal';
import { IntroSplash, playNetStreamChord } from './components/IntroSplash';
import {
  ProfileGate,
  getDefaultProfiles,
  type ViewerProfile,
} from './components/ProfileGate';

type NavTab = 'home' | 'movies' | 'classics' | 'top10' | 'mylist';

interface ContinueWatchingEntry {
  movieId: string;
  watchedAt: number;
  progressPercent: number;
}

const FAQ_ITEMS = [
  {
    question: 'What is NetStream?',
    answer:
      'NetStream is a standalone dark-mode feature cinema streaming application powered by Firebase Authentication and the Internet Archive (archive.org) public feature film library.',
  },
  {
    question: 'Are all movies full-length (> 1 hour) and directly playable?',
    answer:
      'Yes. NetStream queries the Internet Archive Advanced Search API across feature_films, sci-fi_horror, classic_tv, and moviesandfilms, filtering for feature-length films over 60 minutes (1 hour+) and streaming them directly via https://archive.org/embed/{identifier}?autoplay=1.',
  },
  {
    question: 'How does the "Who’s Watching?" multi-profile system work?',
    answer:
      'After signing in with Firebase Email & Password, you can create and customize up to 4 viewer profiles—including a Kids-friendly toggle that filters out horror and adult noir thrillers. Each profile maintains its own Continue Watching row, My List watchlist, and liked titles.',
  },
  {
    question: 'Can I watch in full screen with keyboard or TV remote navigation?',
    answer:
      'Yes. The theater player embeds the official Internet Archive player with full-screen permissions and supports Left/Right arrow keys to browse Watch Next recommendations, Enter to launch, and Escape to exit.',
  },
];

export default function App() {
  // 1. Cinematic Intro Splash State
  const [showIntro, setShowIntro] = useState<boolean>(true);

  // 2. Firebase Auth State
  const [user, setUser] = useState<AppUserProfile | null>(() => getSavedLocalSession());
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [landingEmailInput, setLandingEmailInput] = useState<string>('');
  const [pendingPlayMovie, setPendingPlayMovie] = useState<ArchiveMovie | null>(null);

  // 3. Multi-Profile ("Who's Watching?") State
  const [profiles, setProfiles] = useState<ViewerProfile[]>(() =>
    getDefaultProfiles('Cinema Lover')
  );
  const [activeProfile, setActiveProfile] = useState<ViewerProfile | null>(null);
  const [showProfileGate, setShowProfileGate] = useState<boolean>(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);

  // 4. Internet Archive Catalog & Navigation State
  const [movies, setMovies] = useState<ArchiveMovie[]>(FALLBACK_ARCHIVE_MOVIES);
  const [liveArchiveCount, setLiveArchiveCount] = useState<number>(0);
  const [activeNav, setActiveNav] = useState<NavTab>('home');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // 5. Per-Profile Watchlist, Liked Movies & Continue Watching History
  const [watchlistByProfile, setWatchlistByProfile] = useState<Record<string, string[]>>({});
  const [likesByProfile, setLikesByProfile] = useState<Record<string, string[]>>({});
  const [continueByProfile, setContinueByProfile] = useState<
    Record<string, ContinueWatchingEntry[]>
  >({});

  // 6. Active Theater Player & More Info Modal State
  const [activePlayerMovie, setActivePlayerMovie] = useState<ArchiveMovie | null>(null);
  const [moreInfoMovie, setMoreInfoMovie] = useState<ArchiveMovie | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const mapped = mapFirebaseUser(fbUser);
        setUser(mapped);
      } else {
        const localFallback = getSavedLocalSession();
        setUser(localFallback);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load user's saved profiles and per-profile data when user changes
  useEffect(() => {
    if (!user) {
      setActiveProfile(null);
      setShowProfileGate(false);
      return;
    }

    const storagePrefix = `netstream_user_${user.uid}`;
    try {
      const rawProfiles = localStorage.getItem(`${storagePrefix}_profiles`);
      const loadedProfiles: ViewerProfile[] = rawProfiles
        ? JSON.parse(rawProfiles)
        : getDefaultProfiles(user.displayName);
      setProfiles(loadedProfiles);

      const rawActiveId = sessionStorage.getItem(`${storagePrefix}_active_profile_id`);
      const foundActive = loadedProfiles.find((p) => p.id === rawActiveId) || null;
      if (foundActive) {
        setActiveProfile(foundActive);
        setShowProfileGate(false);
      } else {
        setShowProfileGate(true);
      }

      const rawWatchlist = localStorage.getItem(`${storagePrefix}_watchlist`);
      setWatchlistByProfile(
        rawWatchlist
          ? JSON.parse(rawWatchlist)
          : {
              [loadedProfiles[0]?.id || 'profile-main']: [
                'archive-his-girl-friday-1940',
                'archive-charade-1963',
                'archive-metropolis-1927',
              ],
            }
      );

      const rawLikes = localStorage.getItem(`${storagePrefix}_likes`);
      setLikesByProfile(rawLikes ? JSON.parse(rawLikes) : {});

      const rawContinue = localStorage.getItem(`${storagePrefix}_continue`);
      setContinueByProfile(
        rawContinue
          ? JSON.parse(rawContinue)
          : {
              [loadedProfiles[0]?.id || 'profile-main']: [
                {
                  movieId: 'archive-charade-1963',
                  watchedAt: Date.now() - 3600000,
                  progressPercent: 42,
                },
                {
                  movieId: 'archive-night-of-the-living-dead-1968',
                  watchedAt: Date.now() - 7200000,
                  progressPercent: 68,
                },
              ],
            }
      );
    } catch {
      const defaults = getDefaultProfiles(user.displayName);
      setProfiles(defaults);
      setShowProfileGate(true);
    }
  }, [user?.uid]);

  // Fetch feature-length (> 60m) movies from Internet Archive Advanced Search API
  useEffect(() => {
    let mounted = true;
    fetchInternetArchiveFeatureMovies().then(({ movies: fetched, liveFetchedCount }) => {
      if (!mounted) return;
      setMovies(fetched);
      setLiveArchiveCount(liveFetchedCount);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Helpers to persist per-user profile state
  const saveProfiles = (updated: ViewerProfile[]) => {
    setProfiles(updated);
    if (!user) return;
    try {
      localStorage.setItem(`netstream_user_${user.uid}_profiles`, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
    if (activeProfile && !updated.some((p) => p.id === activeProfile.id)) {
      setActiveProfile(updated[0] || null);
    }
  };

  const handleSelectProfile = (profile: ViewerProfile) => {
    setActiveProfile(profile);
    setShowProfileGate(false);
    if (user) {
      try {
        sessionStorage.setItem(`netstream_user_${user.uid}_active_profile_id`, profile.id);
      } catch {
        // ignore
      }
    }
    if (pendingPlayMovie) {
      handleLaunchPlayer(pendingPlayMovie, profile.id);
      setPendingPlayMovie(null);
    }
  };

  const currentProfileId = activeProfile?.id || profiles[0]?.id || 'profile-main';
  const currentWatchlistIds = watchlistByProfile[currentProfileId] || [];
  const currentLikedIds = likesByProfile[currentProfileId] || [];
  const currentContinueEntries = continueByProfile[currentProfileId] || [];

  const handleToggleWatchlist = async (movie: ArchiveMovie) => {
    if (!user) {
      setPendingPlayMovie(movie);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }

    const existing = watchlistByProfile[currentProfileId] || [];
    const isAdded = existing.includes(movie.id);
    const updatedList = isAdded
      ? existing.filter((id) => id !== movie.id)
      : [movie.id, ...existing];

    const updatedMap = {
      ...watchlistByProfile,
      [currentProfileId]: updatedList,
    };
    setWatchlistByProfile(updatedMap);

    try {
      localStorage.setItem(
        `netstream_user_${user.uid}_watchlist`,
        JSON.stringify(updatedMap)
      );
    } catch {
      // ignore
    }

    // Also sync to Firestore if verified Firebase user
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const uid = auth.currentUser.uid;
      const safeItemId = `${currentProfileId}_${movie.identifier}`
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 64);
      const docPath = `users/${uid}/watchlist`;
      try {
        if (isAdded) {
          await deleteDoc(doc(db, docPath, safeItemId));
        } else {
          await setDoc(doc(db, docPath, safeItemId), {
            userId: uid,
            mediaId: safeItemId,
            title: movie.title.slice(0, 200),
            mediaType: 'movie',
            imdbId: movie.identifier.slice(0, 32),
            tmdbId: String(movie.year),
            addedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }
  };

  const handleToggleLike = (movie: ArchiveMovie) => {
    if (!user) {
      setPendingPlayMovie(movie);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    const existing = likesByProfile[currentProfileId] || [];
    const isLiked = existing.includes(movie.id);
    const updatedList = isLiked
      ? existing.filter((id) => id !== movie.id)
      : [movie.id, ...existing];
    const updatedMap = {
      ...likesByProfile,
      [currentProfileId]: updatedList,
    };
    setLikesByProfile(updatedMap);
    try {
      localStorage.setItem(`netstream_user_${user.uid}_likes`, JSON.stringify(updatedMap));
    } catch {
      // ignore
    }
  };

  const recordContinueWatching = (movie: ArchiveMovie, profileIdOverride?: string) => {
    if (!user) return;
    const pid = profileIdOverride || currentProfileId;
    const existing = continueByProfile[pid] || [];
    const prevEntry = existing.find((e) => e.movieId === movie.id);
    const nextProgress = prevEntry
      ? Math.min(95, prevEntry.progressPercent + 15)
      : 28;

    const updatedEntries: ContinueWatchingEntry[] = [
      { movieId: movie.id, watchedAt: Date.now(), progressPercent: nextProgress },
      ...existing.filter((e) => e.movieId !== movie.id),
    ].slice(0, 12);

    const updatedMap = {
      ...continueByProfile,
      [pid]: updatedEntries,
    };
    setContinueByProfile(updatedMap);
    try {
      localStorage.setItem(`netstream_user_${user.uid}_continue`, JSON.stringify(updatedMap));
    } catch {
      // ignore
    }
  };

  const handleLaunchPlayer = (movie: ArchiveMovie, profileIdOverride?: string) => {
    if (!user) {
      setPendingPlayMovie(movie);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    recordContinueWatching(movie, profileIdOverride);
    setMoreInfoMovie(null);
    setActivePlayerMovie(movie);
  };

  const handleOpenMoreInfo = (movie: ArchiveMovie) => {
    if (!user) {
      setPendingPlayMovie(movie);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    setMoreInfoMovie(movie);
  };

  const handleAuthSuccess = (authenticatedUser: AppUserProfile) => {
    setUser(authenticatedUser);
    setAuthModalOpen(false);
    setShowProfileGate(true);
  };

  const handleSignOut = async () => {
    if (user) {
      sessionStorage.removeItem(`netstream_user_${user.uid}_active_profile_id`);
    }
    await signOutAccount();
    setUser(null);
    setActiveProfile(null);
    setProfileMenuOpen(false);
    setActiveNav('home');
  };

  // Profile-aware movie catalog (respects Kids toggle when activeProfile.isKids is true)
  const profileMovies = useMemo(() => {
    if (activeProfile?.isKids) {
      return movies.filter((m) => m.isKidsFriendly);
    }
    return movies;
  }, [movies, activeProfile?.isKids]);

  const spotlightMovie = useMemo(() => {
    return (
      profileMovies.find((m) => m.identifier === 'Charade1963') ||
      profileMovies[0] ||
      FALLBACK_ARCHIVE_MOVIES[0]
    );
  }, [profileMovies]);

  // Category Row slices (all > 60 minutes)
  const top10Movies = useMemo(() => {
    return profileMovies
      .slice()
      .sort((a, b) => (b.downloads || 0) - (a.downloads || 0))
      .slice(0, 10);
  }, [profileMovies]);

  const continueWatchingMovies = useMemo(() => {
    return currentContinueEntries
      .map((entry) => {
        const found = profileMovies.find((m) => m.id === entry.movieId);
        return found ? { movie: found, progressPercent: entry.progressPercent } : null;
      })
      .filter((x): x is { movie: ArchiveMovie; progressPercent: number } => x !== null);
  }, [currentContinueEntries, profileMovies]);

  const trendingMovies = useMemo(() => profileMovies.slice(0, 12), [profileMovies]);

  const actionAdventureMovies = useMemo(
    () =>
      profileMovies.filter(
        (m) => m.genres.includes('Action') || m.genres.includes('Adventure')
      ),
    [profileMovies]
  );

  const sciFiThrillerMovies = useMemo(
    () =>
      profileMovies.filter(
        (m) => m.genres.includes('Sci-Fi') || m.genres.includes('Thriller')
      ),
    [profileMovies]
  );

  const horrorMysteryMovies = useMemo(
    () =>
      profileMovies.filter(
        (m) => m.genres.includes('Horror') || m.genres.includes('Mystery')
      ),
    [profileMovies]
  );

  const comedyClassicMovies = useMemo(
    () =>
      profileMovies.filter(
        (m) => m.genres.includes('Comedy') || m.genres.includes('Classic Cinema')
      ),
    [profileMovies]
  );

  const docWorldMovies = useMemo(
    () =>
      profileMovies.filter(
        (m) => m.genres.includes('Documentaries') || m.genres.includes('World Cinema')
      ),
    [profileMovies]
  );

  const myListMovies = useMemo(
    () => profileMovies.filter((m) => currentWatchlistIds.includes(m.id)),
    [profileMovies, currentWatchlistIds]
  );

  const allGenres = useMemo(() => {
    const set = new Set<string>(['All']);
    profileMovies.forEach((m) => m.genres.forEach((g) => set.add(g)));
    return Array.from(set);
  }, [profileMovies]);

  const filteredMovies = useMemo(() => {
    return profileMovies.filter((movie) => {
      if (activeNav === 'classics' && movie.year > 1955) return false;
      if (activeNav === 'top10' && !top10Movies.some((t) => t.id === movie.id)) return false;
      if (activeNav === 'mylist' && !currentWatchlistIds.includes(movie.id)) return false;
      if (selectedGenre !== 'All' && !movie.genres.includes(selectedGenre)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          movie.title.toLowerCase().includes(q) ||
          movie.identifier.toLowerCase().includes(q) ||
          movie.director.toLowerCase().includes(q) ||
          movie.cast.some((c) => c.toLowerCase().includes(q)) ||
          movie.genres.some((g) => g.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [profileMovies, activeNav, top10Movies, currentWatchlistIds, selectedGenre, searchQuery]);

  // Show Intro Splash Animation on launch
  if (showIntro) {
    return <IntroSplash onComplete={() => setShowIntro(false)} />;
  }

  // Show "Who's Watching?" Multi-Profile Selector after authentication when no profile is selected
  if (user && (showProfileGate || !activeProfile)) {
    return (
      <ProfileGate
        profiles={profiles}
        onSelectProfile={handleSelectProfile}
        onUpdateProfiles={saveProfiles}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#141414] text-[#F5F5F5] flex flex-col">
      {/* Sticky Glassmorphic Top Navbar — 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-8 px-6 lg:px-12 py-4 bg-[#141414]/90 backdrop-blur-md border-b border-neutral-900">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveNav('home');
            setSearchQuery('');
            setSelectedGenre('All');
          }}
          className="font-display text-3xl tracking-wider text-[#E50914] whitespace-nowrap shrink-0"
        >
          NETSTREAM
        </a>

        {/* Zone 2: 5 Concise Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-300">
          {(
            [
              { id: 'home', label: 'Home' },
              { id: 'movies', label: 'Movies' },
              { id: 'classics', label: 'Classics' },
              { id: 'top10', label: 'Top 10' },
              { id: 'mylist', label: 'My List' },
            ] as { id: NavTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (!user) {
                  setPendingPlayMovie(null);
                  setAuthModalMode('signin');
                  setAuthModalOpen(true);
                  return;
                }
                setActiveNav(tab.id);
              }}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeNav === tab.id
                  ? 'text-white underline decoration-[#E50914] decoration-2 underline-offset-8'
                  : 'hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 Primary Action (Sign In when logged out, Profile Switcher when logged in) */}
        <div className="relative shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={() => {
                setPendingPlayMovie(null);
                setAuthModalMode('signin');
                setAuthModalOpen(true);
              }}
              className="px-4 py-2 bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span
                  className={`w-6 h-6 rounded bg-gradient-to-br ${
                    activeProfile?.avatarColor || 'from-[#E50914] to-[#8a050c]'
                  } flex items-center justify-center text-sm`}
                >
                  {activeProfile?.avatarEmoji || '🎬'}
                </span>
                <span className="max-w-[130px] truncate">
                  {activeProfile?.name || user.displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-md bg-[#181818] border border-neutral-800 shadow-2xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-neutral-800">
                    <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">
                      Switch Viewer Profile
                    </p>
                  </div>

                  {profiles.map((prof) => (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleSelectProfile(prof);
                      }}
                      className={`w-full px-4 py-2 text-left text-xs flex items-center justify-between hover:bg-neutral-800 cursor-pointer ${
                        prof.id === activeProfile?.id
                          ? 'text-white font-semibold'
                          : 'text-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span
                          className={`w-6 h-6 rounded bg-gradient-to-br ${prof.avatarColor} flex items-center justify-center text-xs shrink-0`}
                        >
                          {prof.avatarEmoji}
                        </span>
                        <span className="truncate">{prof.name}</span>
                      </div>
                      {prof.isKids && (
                        <span className="text-[10px] text-emerald-400 font-mono-code">KIDS</span>
                      )}
                    </button>
                  ))}

                  <div className="my-1 border-t border-neutral-800" />

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setShowProfileGate(true);
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>Who&apos;s Watching? (Manage)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      playNetStreamChord();
                      setShowIntro(true);
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>Replay NetStream Intro</span>
                  </button>

                  <div className="my-1 border-t border-neutral-800" />

                  <div className="px-4 py-1.5 text-[11px] text-neutral-500 truncate">
                    Account: {user.email}
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full px-4 py-2 text-left text-xs text-red-400 hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out of NetStream</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* LANDING PREVIEW (Before Authentication) */}
      {!user ? (
        <main className="flex-1">
          {/* Cinematic Hero Showcase */}
          <section className="relative min-h-[560px] lg:min-h-[640px] flex items-center overflow-hidden border-b border-neutral-900">
            <img
              src={HERO_BACKDROP_IMAGE}
              alt="NetStream Feature Cinema Backdrop"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-black/70 to-black/60" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/80 to-transparent" />

            <div className="relative z-10 max-w-5xl mx-auto px-6 lg:px-12 py-20 w-full">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#E50914] mb-3">
                NETSTREAM · INTERNET ARCHIVE FEATURE-LENGTH (&gt; 1 HOUR) CINEMA
              </p>
              <h1
                className="font-display text-5xl sm:text-6xl lg:text-7xl text-white tracking-wide max-w-3xl leading-[1.02]"
                style={{ textWrap: 'balance' }}
              >
                Unlimited Full-Length Feature Movies. Direct Theater Streaming.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-neutral-300 max-w-2xl leading-relaxed">
                Stream classic masterpieces, sci-fi thrillers, horror legends, and world cinema over
                60 minutes long directly from Internet Archive (<code className="font-mono-code">archive.org</code>)
                with zero pop-up ads.
              </p>

              {/* Email/Password Get Started Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setPendingPlayMovie(null);
                  setAuthModalMode('signup');
                  setAuthModalOpen(true);
                }}
                className="mt-8 max-w-2xl"
              >
                <p className="text-sm text-neutral-300 mb-3">
                  Ready to watch? Enter your email to create or sign in to your Firebase member
                  account.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="email"
                    value={landingEmailInput}
                    onChange={(e) => setLandingEmailInput(e.target.value)}
                    placeholder="Email address (e.g. member@netstream.tv)"
                    className="flex-1 px-4 py-3.5 rounded bg-black/80 border border-neutral-700 text-sm text-white placeholder-neutral-400 focus:outline-none focus:border-[#E50914]"
                  />
                  <button
                    type="submit"
                    className="px-7 py-3.5 bg-[#E50914] hover:bg-[#f6121d] text-white font-semibold text-sm rounded flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Get Started</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-neutral-400">
                <span>100% Feature-Length (&gt; 1 Hour)</span>
                <span aria-hidden="true">·</span>
                <span>Direct Archive.org Embed Player</span>
                <span aria-hidden="true">·</span>
                <span>Up to 4 &ldquo;Who&apos;s Watching?&rdquo; Viewer Profiles</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    playNetStreamChord();
                    setShowIntro(true);
                  }}
                  className="text-neutral-200 hover:text-white underline cursor-pointer"
                >
                  Replay Intro Animation
                </button>
              </div>
            </div>
          </section>

          {/* Top 10 Preview Row on Landing Page */}
          <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-12 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl tracking-wide text-white">
                  Top 10 Feature Movies on NetStream Today
                </h2>
                <p className="text-sm text-neutral-400 mt-1">
                  Click any full-length feature below to sign in with Firebase Email &amp; Password
                  and start watching immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingPlayMovie(null);
                  setAuthModalMode('signin');
                  setAuthModalOpen(true);
                }}
                className="px-4 py-2 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-white flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-[#E50914]" />
                <span>Sign In to Unlock All {movies.length} Feature Films</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
              {top10Movies.map((movie, idx) => (
                <div
                  key={movie.id}
                  onClick={() => handleLaunchPlayer(movie)}
                  className="group relative rounded-md overflow-hidden bg-[#181818] border border-neutral-800 hover:border-[#E50914] transition-transform duration-200 hover:-translate-y-1 cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900">
                    <ResilientPoster
                      src={movie.posterUrl}
                      alt={movie.title}
                      title={movie.title}
                      subtitle={movie.runtimeDisplay}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent" />

                    {/* Large Netflix Top 10 Rank Badge */}
                    <div
                      className="absolute top-2 left-2.5 font-display text-5xl leading-none text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] select-none"
                      style={{ WebkitTextStroke: '1.5px #E50914' }}
                    >
                      {idx + 1}
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="px-3.5 py-2 rounded bg-[#E50914] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xl">
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Sign In to Play</span>
                      </div>
                    </div>

                    <div className="absolute bottom-2.5 left-3 right-3">
                      <h3 className="text-sm font-semibold text-white truncate">{movie.title}</h3>
                      <div className="flex items-center gap-1.5 text-[11px] text-neutral-300 mt-0.5 font-mono-code">
                        <span>{movie.year}</span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.runtimeDisplay}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400">{movie.matchScore}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Interactive FAQ Accordion Section */}
          <section className="max-w-4xl mx-auto px-6 lg:px-12 py-12 border-t border-neutral-900">
            <h2 className="font-display text-3xl sm:text-4xl tracking-wide text-white text-center mb-8">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2.5">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={faq.question}
                    className="rounded bg-[#1c1c1c] border border-neutral-800 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#252525] transition-colors cursor-pointer"
                    >
                      <span className="text-base font-semibold text-white">{faq.question}</span>
                      <Plus
                        className={`w-5 h-5 text-neutral-300 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-45 text-[#E50914]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 pt-2 text-sm text-neutral-300 leading-relaxed border-t border-neutral-800/80">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      ) : (
        /* AUTHENTICATED FULL NETFLIX HOME UI */
        <main className="flex-1">
          {/* Full-Bleed Spotlight Hero Banner */}
          <section className="relative min-h-[480px] lg:min-h-[560px] flex items-end overflow-hidden border-b border-neutral-900">
            <img
              src={spotlightMovie.backdropUrl || HERO_BACKDROP_IMAGE}
              alt={spotlightMovie.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/80 to-transparent" />

            <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-12 pb-12 pt-24 w-full">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300 font-mono-code mb-2">
                <span className="text-[#E50914] font-semibold">NETSTREAM SPOTLIGHT</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-semibold">
                  {spotlightMovie.matchScore}% Match
                </span>
                <span aria-hidden="true">·</span>
                <span>{spotlightMovie.year}</span>
                <span aria-hidden="true">·</span>
                <span>{spotlightMovie.rating}</span>
                <span aria-hidden="true">·</span>
                <span>{spotlightMovie.runtimeDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>Archive ID: {spotlightMovie.identifier}</span>
              </div>

              <h1
                className="font-display text-5xl sm:text-6xl lg:text-7xl text-white tracking-wide max-w-3xl leading-none"
                style={{ textWrap: 'balance' }}
              >
                {spotlightMovie.title}
              </h1>

              <p className="mt-3 text-sm sm:text-base text-neutral-200 max-w-2xl leading-relaxed">
                {spotlightMovie.overview}
              </p>

              <p className="mt-2 text-xs text-neutral-400">
                Directed by <span className="text-neutral-200">{spotlightMovie.director}</span> ·
                Starring <span className="text-neutral-200">{spotlightMovie.cast.join(', ')}</span>
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleLaunchPlayer(spotlightMovie)}
                  className="px-6 py-3 rounded bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play ({spotlightMovie.runtimeDisplay})</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenMoreInfo(spotlightMovie)}
                  className="px-5 py-3 rounded bg-neutral-800/90 hover:bg-neutral-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Info className="w-4 h-4" />
                  <span>More Info</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleWatchlist(spotlightMovie)}
                  className="px-4 py-3 rounded bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {currentWatchlistIds.includes(spotlightMovie.id) ? (
                    <>
                      <Check className="w-4 h-4 text-[#E50914]" />
                      <span>In My List</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>+ My List</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Live Instant Search Bar & Genre Filters */}
          <section className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-7 pb-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800/80">
              <div className="relative w-full lg:w-96">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Instant search title, actor, director, or Archive ID..."
                  className="w-full pl-10 pr-4 py-2 bg-[#1c1c1c] border border-neutral-800 rounded text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {allGenres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedGenre === genre
                        ? 'bg-[#E50914] text-white'
                        : 'bg-[#1c1c1c] text-neutral-400 hover:text-white border border-neutral-800'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>

              <div className="text-xs text-neutral-400 font-mono-code shrink-0">
                <span>
                  {profileMovies.length} Feature Films (&gt; 1h){' '}
                  {liveArchiveCount > 0 ? `· +${liveArchiveCount} Live Archive.org` : ''}
                </span>
              </div>
            </div>
          </section>

          {/* Filtered Search / Tab View OR Full Multi-Row Netflix Home */}
          {searchQuery.trim() || selectedGenre !== 'All' || activeNav !== 'home' ? (
            <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-3xl tracking-wide text-white">
                  {activeNav === 'top10'
                    ? 'Top 10 Movies on NetStream Today'
                    : activeNav === 'classics'
                      ? 'Golden Age Classic Cinema'
                      : activeNav === 'mylist'
                        ? `My List for ${activeProfile?.name}`
                        : 'Feature Film Results'}{' '}
                  ({filteredMovies.length})
                </h2>
                {(searchQuery || selectedGenre !== 'All' || activeNav !== 'home') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedGenre('All');
                      setActiveNav('home');
                    }}
                    className="text-xs text-[#E50914] hover:underline cursor-pointer"
                  >
                    Return to All Rows
                  </button>
                )}
              </div>

              {filteredMovies.length === 0 ? (
                <div className="p-12 rounded-md bg-[#181818] border border-neutral-800 text-center space-y-3">
                  <p className="text-base font-medium text-white">
                    No feature-length films matched your filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedGenre('All');
                      setActiveNav('home');
                    }}
                    className="px-4 py-2 rounded bg-[#E50914] text-white text-xs font-semibold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                  {filteredMovies.map((movie, idx) => (
                    <NetflixMovieCard
                      key={movie.id}
                      movie={movie}
                      rankBadge={activeNav === 'top10' ? idx + 1 : undefined}
                      isInWatchlist={currentWatchlistIds.includes(movie.id)}
                      isLiked={currentLikedIds.includes(movie.id)}
                      onPlay={() => handleLaunchPlayer(movie)}
                      onToggleWatchlist={() => handleToggleWatchlist(movie)}
                      onToggleLike={() => handleToggleLike(movie)}
                      onMoreInfo={() => handleOpenMoreInfo(movie)}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : (
            /* ALL 9 REQUESTED INTERACTIVE NETFLIX HORIZONTAL SCROLL ROWS */
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6 space-y-10">
              {/* 1. Continue Watching for {ProfileName} */}
              {continueWatchingMovies.length > 0 && (
                <NetflixHorizontalRow
                  title={`Continue Watching for ${activeProfile?.name || 'You'}`}
                  subtitle="Persisted automatically whenever you open a movie"
                  movies={continueWatchingMovies.map((c) => c.movie)}
                  progressByMovieId={Object.fromEntries(
                    continueWatchingMovies.map((c) => [c.movie.id, c.progressPercent])
                  )}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={handleLaunchPlayer}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 2. Top 10 Movies on NetStream Today */}
              <NetflixHorizontalRow
                title="Top 10 Movies on NetStream Today"
                subtitle="Most-streamed full-length feature films (> 1 hour) from Internet Archive"
                movies={top10Movies}
                showTop10Rank
                watchlistIds={currentWatchlistIds}
                likedIds={currentLikedIds}
                onPlay={handleLaunchPlayer}
                onToggleWatchlist={handleToggleWatchlist}
                onToggleLike={handleToggleLike}
                onMoreInfo={handleOpenMoreInfo}
              />

              {/* 3. Trending Now */}
              <NetflixHorizontalRow
                title="Trending Now"
                subtitle="Directly embeddable feature presentations"
                movies={trendingMovies}
                watchlistIds={currentWatchlistIds}
                likedIds={currentLikedIds}
                onPlay={handleLaunchPlayer}
                onToggleWatchlist={handleToggleWatchlist}
                onToggleLike={handleToggleLike}
                onMoreInfo={handleOpenMoreInfo}
              />

              {/* 4. Action & Adventure */}
              {actionAdventureMovies.length > 0 && (
                <NetflixHorizontalRow
                  title="Action & Adventure"
                  subtitle="High-stakes locomotive chases, swashbucklers, and classic westerns"
                  movies={actionAdventureMovies}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={handleLaunchPlayer}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 5. Sci-Fi & Thrillers */}
              {sciFiThrillerMovies.length > 0 && (
                <NetflixHorizontalRow
                  title="Sci-Fi & Thrillers"
                  subtitle="Dystopian futures, film noir mysteries, and suspense"
                  movies={sciFiThrillerMovies}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={handleLaunchPlayer}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 6. Horror & Mystery */}
              {horrorMysteryMovies.length > 0 && (
                <NetflixHorizontalRow
                  title="Horror & Mystery"
                  subtitle="Supernatural classics, haunted mansions, and detective cases"
                  movies={horrorMysteryMovies}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={handleLaunchPlayer}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 7. Comedy & Classic Cinema */}
              {comedyClassicMovies.length > 0 && (
                <NetflixHorizontalRow
                  title="Comedy & Classic Cinema"
                  subtitle="Screwball comedies, musical romances, and Golden Age masterpieces"
                  movies={comedyClassicMovies}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={handleLaunchPlayer}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 8. Documentaries & World Cinema */}
              {docWorldMovies.length > 0 && (
                <NetflixHorizontalRow
                  title="Documentaries & World Cinema"
                  subtitle="International landmark cinema and feature documentaries"
                  movies={docWorldMovies}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={handleLaunchPlayer}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 9. My List */}
              {myListMovies.length > 0 && (
                <NetflixHorizontalRow
                  title={`My List (${activeProfile?.name})`}
                  subtitle="Your saved feature-length watchlist"
                  movies={myListMovies}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={handleLaunchPlayer}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}
            </div>
          )}
        </main>
      )}

      {/* Quiet Footer */}
      <footer className="mt-16 border-t border-neutral-900 bg-[#0d0d0d] py-10 px-6 lg:px-12 text-xs text-neutral-500">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="font-display text-xl text-[#E50914] tracking-wider mr-3">
              NETSTREAM
            </span>
            <span>
              Powered by Firebase Auth &amp; Internet Archive (<code className="font-mono-code">archive.org</code>)
              Feature-Length Cinema
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-neutral-400">
            <button
              type="button"
              onClick={() => {
                playNetStreamChord();
                setShowIntro(true);
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Replay Intro Splash
            </button>
            {user && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setShowProfileGate(true)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Who&apos;s Watching?
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Firebase Email/Password Authentication Modal */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        initialEmail={landingEmailInput}
        pendingTitle={pendingPlayMovie}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingPlayMovie(null);
        }}
        onSuccess={handleAuthSuccess}
      />

      {/* "More Info" Detail Modal */}
      <MoreInfoModal
        movie={moreInfoMovie}
        allMovies={profileMovies}
        isInWatchlist={moreInfoMovie ? currentWatchlistIds.includes(moreInfoMovie.id) : false}
        isLiked={moreInfoMovie ? currentLikedIds.includes(moreInfoMovie.id) : false}
        onPlay={(m) => handleLaunchPlayer(m)}
        onToggleWatchlist={handleToggleWatchlist}
        onToggleLike={handleToggleLike}
        onSelectRelated={(m) => setMoreInfoMovie(m)}
        onClose={() => setMoreInfoMovie(null)}
      />

      {/* Full-Screen-Ready Internet Archive Theater Player Modal */}
      <StreamPlayerModal
        movie={activePlayerMovie}
        allMovies={profileMovies}
        isInWatchlist={
          activePlayerMovie ? currentWatchlistIds.includes(activePlayerMovie.id) : false
        }
        isLiked={activePlayerMovie ? currentLikedIds.includes(activePlayerMovie.id) : false}
        onToggleWatchlist={handleToggleWatchlist}
        onToggleLike={handleToggleLike}
        onSelectWatchNext={(nextMovie) => handleLaunchPlayer(nextMovie)}
        onClose={() => setActivePlayerMovie(null)}
      />
    </div>
  );
}

interface NetflixHorizontalRowProps {
  title: string;
  subtitle?: string;
  movies: ArchiveMovie[];
  showTop10Rank?: boolean;
  progressByMovieId?: Record<string, number>;
  watchlistIds: string[];
  likedIds: string[];
  onPlay: (movie: ArchiveMovie) => void;
  onToggleWatchlist: (movie: ArchiveMovie) => void;
  onToggleLike: (movie: ArchiveMovie) => void;
  onMoreInfo: (movie: ArchiveMovie) => void;
}

const NetflixHorizontalRow: React.FC<NetflixHorizontalRowProps> = ({
  title,
  subtitle,
  movies,
  showTop10Rank = false,
  progressByMovieId,
  watchlistIds,
  likedIds,
  onPlay,
  onToggleWatchlist,
  onToggleLike,
  onMoreInfo,
}) => {
  const rowRef = useRef<HTMLDivElement | null>(null);

  const scrollRow = (direction: 'left' | 'right') => {
    if (!rowRef.current) return;
    const amount = rowRef.current.clientWidth * 0.78;
    rowRef.current.scrollBy({
      left: direction === 'left' ? -amount : amount,
      behavior: 'smooth',
    });
  };

  return (
    <section className="relative group/row space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
        <h2 className="font-display text-2xl sm:text-3xl tracking-wide text-white">{title}</h2>
        {subtitle && <p className="text-xs text-neutral-400 font-mono-code">{subtitle}</p>}
      </div>

      <div className="relative">
        {/* Left Scroll Arrow */}
        <button
          type="button"
          onClick={() => scrollRow('left')}
          aria-label={`Scroll ${title} left`}
          className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-10 h-28 rounded-r bg-black/75 hover:bg-[#E50914] text-white items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity cursor-pointer shadow-xl"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* Scrollable Movie Cards Container */}
        <div
          ref={rowRef}
          className="flex items-stretch gap-4 overflow-x-auto no-scrollbar pb-2 pt-1 scroll-smooth"
        >
          {movies.map((movie, idx) => (
            <div
              key={movie.id}
              className="w-52 sm:w-60 shrink-0"
            >
              <NetflixMovieCard
                movie={movie}
                rankBadge={showTop10Rank ? idx + 1 : undefined}
                progressPercent={progressByMovieId?.[movie.id]}
                isInWatchlist={watchlistIds.includes(movie.id)}
                isLiked={likedIds.includes(movie.id)}
                onPlay={() => onPlay(movie)}
                onToggleWatchlist={() => onToggleWatchlist(movie)}
                onToggleLike={() => onToggleLike(movie)}
                onMoreInfo={() => onMoreInfo(movie)}
              />
            </div>
          ))}
        </div>

        {/* Right Scroll Arrow */}
        <button
          type="button"
          onClick={() => scrollRow('right')}
          aria-label={`Scroll ${title} right`}
          className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-20 w-10 h-28 rounded-l bg-black/75 hover:bg-[#E50914] text-white items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity cursor-pointer shadow-xl"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </section>
  );
};

interface NetflixMovieCardProps {
  movie: ArchiveMovie;
  rankBadge?: number;
  progressPercent?: number;
  isInWatchlist: boolean;
  isLiked: boolean;
  onPlay: () => void;
  onToggleWatchlist: () => void;
  onToggleLike: () => void;
  onMoreInfo: () => void;
}

const NetflixMovieCard: React.FC<NetflixMovieCardProps> = ({
  movie,
  rankBadge,
  progressPercent,
  isInWatchlist,
  isLiked,
  onPlay,
  onToggleWatchlist,
  onToggleLike,
  onMoreInfo,
}) => {
  return (
    <div className="group relative rounded-md overflow-hidden bg-[#181818] border border-neutral-800/90 hover:border-neutral-500 transition-transform duration-200 hover:scale-[1.03] flex flex-col justify-between h-full shadow-lg">
      {/* Poster Container */}
      <div
        onClick={onPlay}
        className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900 cursor-pointer"
      >
        <ResilientPoster
          src={movie.posterUrl}
          alt={movie.title}
          title={movie.title}
          subtitle={movie.runtimeDisplay}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

        {/* Large Netflix Top 10 Rank Badge when enabled */}
        {rankBadge !== undefined && (
          <div
            className="absolute top-2 left-2.5 font-display text-5xl leading-none text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] select-none"
            style={{ WebkitTextStroke: '1.5px #E50914' }}
          >
            {rankBadge}
          </div>
        )}

        {/* Center Hover Play Button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-2xl">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
        </div>

        {/* Bottom Title & Unboxed Match/Year/Runtime Metadata */}
        <div className="absolute bottom-2.5 left-3 right-3">
          <h3 className="text-sm font-semibold text-white truncate">{movie.title}</h3>
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-300 mt-0.5 font-mono-code">
            <span className="text-emerald-400 font-semibold">{movie.matchScore}%</span>
            <span aria-hidden="true">·</span>
            <span>{movie.year}</span>
            <span aria-hidden="true">·</span>
            <span>{movie.runtimeDisplay}</span>
          </div>
          <p className="text-[11px] text-neutral-400 truncate mt-0.5">
            {movie.genres.slice(0, 3).join(' · ')}
          </p>
        </div>

        {/* Continue Watching Progress Bar */}
        {progressPercent !== undefined && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-neutral-800">
            <div
              className="h-full bg-[#E50914]"
              style={{ width: `${Math.min(100, Math.max(10, progressPercent))}%` }}
            />
          </div>
        )}
      </div>

      {/* Interactive Card Action Bar (Play, + My List, Like/Thumbs-Up, More Info) */}
      <div className="p-2.5 bg-[#181818] border-t border-neutral-800/80 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPlay}
            aria-label={`Play ${movie.title}`}
            className="w-7 h-7 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          </button>

          <button
            type="button"
            onClick={onToggleWatchlist}
            aria-label={isInWatchlist ? 'Remove from My List' : 'Add to My List'}
            className="w-7 h-7 rounded-full bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isInWatchlist ? (
              <Check className="w-3.5 h-3.5 text-[#E50914]" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLike}
            aria-label={`Like ${movie.title}`}
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isLiked
                ? 'bg-[#E50914]/20 border-[#E50914] text-[#E50914]'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-700 text-neutral-300'
            }`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={onMoreInfo}
          aria-label={`More info about ${movie.title}`}
          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] font-medium text-neutral-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Info className="w-3 h-3" />
          <span>More Info</span>
        </button>
      </div>
    </div>
  );
};

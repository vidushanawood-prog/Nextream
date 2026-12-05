/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
  Users,
  RotateCcw,
  Youtube,
  AlertCircle,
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
  fetchAllTmdbCatalogRows,
  searchTmdbMulti,
  type TmdbMediaItem,
  type TmdbCatalogSections,
} from './data/catalog';
import { ResilientPoster } from './components/ResilientPoster';
import { AuthModal } from './components/AuthModal';
import { StreamPlayerModal, type PlayerServerTab } from './components/StreamPlayerModal';
import { MoreInfoModal } from './components/MoreInfoModal';
import { IntroSplash, playNetStreamChord } from './components/IntroSplash';
import {
  ProfileGate,
  getDefaultProfiles,
  type ViewerProfile,
} from './components/ProfileGate';

type NavTab = 'home' | 'movies' | 'tv' | 'top10' | 'mylist';

interface ContinueWatchingEntry {
  item: TmdbMediaItem;
  watchedAt: number;
  progressPercent: number;
}

const FAQ_ITEMS = [
  {
    question: 'How does NetStream fetch its movie and TV catalog?',
    answer:
      'Every movie and TV series shown on NetStream is fetched live at runtime from the official TMDB API v3 (https://api.themoviedb.org/3) across /trending/all/day, /movie/popular, /movie/top_rated, /tv/popular, /discover/movie, and /search/multi.',
  },
  {
    question: 'What streaming options are available inside the Player Modal?',
    answer:
      'When you open a movie or TV series, NetStream calls /movie/{id}?append_to_response=external_ids,videos,similar or /tv/{id}?append_to_response=external_ids,videos,similar to load the official YouTube trailer alongside Server 1 (VidSrc via TMDB ID) and Server 2 (2Embed via IMDB ID).',
  },
  {
    question: 'How does the "Who’s Watching?" multi-profile system work?',
    answer:
      'After signing in with Firebase Email & Password, you can create and switch between up to 4 viewer profiles (including a Kids-friendly toggle). Each profile maintains its own Continue Watching row, My List watchlist, and liked titles.',
  },
];

export default function App() {
  // 1. Cinematic Intro Splash State
  const [showIntro, setShowIntro] = useState<boolean>(true);

  // 2. Firebase Auth State
  const [user, setUser] = useState<AppUserProfile | null>(() => getSavedLocalSession());
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [landingEmailInput, setLandingEmailInput] = useState<string>('');
  const [pendingPlayItem, setPendingPlayItem] = useState<TmdbMediaItem | null>(null);

  // 3. Multi-Profile ("Who's Watching?") State
  const [profiles, setProfiles] = useState<ViewerProfile[]>(() =>
    getDefaultProfiles('Cinema Lover')
  );
  const [activeProfile, setActiveProfile] = useState<ViewerProfile | null>(null);
  const [showProfileGate, setShowProfileGate] = useState<boolean>(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);

  // 4. Live TMDB API v3 Catalog State (Zero hardcoded movies)
  const [sections, setSections] = useState<TmdbCatalogSections>({
    trendingAllDay: [],
    popularMovies: [],
    topRatedMovies: [],
    popularTv: [],
    actionSciFiMovies: [],
    horrorMysteryMovies: [],
    allItems: [],
  });
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavTab>('home');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<TmdbMediaItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // 5. Per-Profile Watchlist, Liked Titles & Continue Watching (storing full live TMDB item objects)
  const [watchlistByProfile, setWatchlistByProfile] = useState<
    Record<string, TmdbMediaItem[]>
  >({});
  const [likesByProfile, setLikesByProfile] = useState<Record<string, string[]>>({});
  const [continueByProfile, setContinueByProfile] = useState<
    Record<string, ContinueWatchingEntry[]>
  >({});

  // 6. Active Player Modal & More Info Modal State
  const [activePlayerItem, setActivePlayerItem] = useState<TmdbMediaItem | null>(null);
  const [activePlayerTab, setActivePlayerTab] = useState<PlayerServerTab>('vidsrc');
  const [activePlayerSeason, setActivePlayerSeason] = useState<number>(1);
  const [activePlayerEpisode, setActivePlayerEpisode] = useState<number>(1);
  const [moreInfoItem, setMoreInfoItem] = useState<TmdbMediaItem | null>(null);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser(mapFirebaseUser(fbUser));
      } else {
        setUser(getSavedLocalSession());
      }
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

    const storagePrefix = `netstream_live_tmdb_${user.uid}`;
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
      setWatchlistByProfile(rawWatchlist ? JSON.parse(rawWatchlist) : {});

      const rawLikes = localStorage.getItem(`${storagePrefix}_likes`);
      setLikesByProfile(rawLikes ? JSON.parse(rawLikes) : {});

      const rawContinue = localStorage.getItem(`${storagePrefix}_continue`);
      setContinueByProfile(rawContinue ? JSON.parse(rawContinue) : {});
    } catch {
      const defaults = getDefaultProfiles(user.displayName);
      setProfiles(defaults);
      setShowProfileGate(true);
    }
  }, [user?.uid]);

  // Fetch all 6 TMDB API v3 catalog endpoints live
  const loadLiveTmdbCatalog = useCallback(() => {
    setCatalogLoading(true);
    setCatalogError(null);
    fetchAllTmdbCatalogRows()
      .then((fetchedSections) => {
        setSections(fetchedSections);
      })
      .catch((err: unknown) => {
        setCatalogError(
          err instanceof Error ? err.message : 'Unable to reach TMDB API v3.'
        );
      })
      .finally(() => {
        setCatalogLoading(false);
      });
  }, []);

  useEffect(() => {
    loadLiveTmdbCatalog();
  }, [loadLiveTmdbCatalog]);

  // Debounced Live Multi-Search (`/search/multi?query={query}`)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let mounted = true;
    setIsSearching(true);
    const timer = setTimeout(() => {
      searchTmdbMulti(searchQuery)
        .then((results) => {
          if (!mounted) return;
          setSearchResults(results);
        })
        .catch(() => {
          if (mounted) setSearchResults([]);
        })
        .finally(() => {
          if (mounted) setIsSearching(false);
        });
    }, 240);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const saveProfiles = (updated: ViewerProfile[]) => {
    setProfiles(updated);
    if (!user) return;
    try {
      localStorage.setItem(
        `netstream_live_tmdb_${user.uid}_profiles`,
        JSON.stringify(updated)
      );
    } catch {
      // ignore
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
        sessionStorage.setItem(
          `netstream_live_tmdb_${user.uid}_active_profile_id`,
          profile.id
        );
      } catch {
        // ignore
      }
    }
    if (pendingPlayItem) {
      handleLaunchPlayer(pendingPlayItem, 'vidsrc', 1, 1, profile.id);
      setPendingPlayItem(null);
    }
  };

  const currentProfileId = activeProfile?.id || profiles[0]?.id || 'profile-main';
  const currentWatchlistItems = watchlistByProfile[currentProfileId] || [];
  const currentWatchlistIds = useMemo(
    () => currentWatchlistItems.map((i) => i.id),
    [currentWatchlistItems]
  );
  const currentLikedIds = likesByProfile[currentProfileId] || [];
  const currentContinueEntries = continueByProfile[currentProfileId] || [];

  const handleToggleWatchlist = async (item: TmdbMediaItem) => {
    if (!user) {
      setPendingPlayItem(item);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }

    const existing = watchlistByProfile[currentProfileId] || [];
    const isAdded = existing.some((i) => i.id === item.id);
    const updatedList = isAdded
      ? existing.filter((i) => i.id !== item.id)
      : [item, ...existing];

    const updatedMap = {
      ...watchlistByProfile,
      [currentProfileId]: updatedList,
    };
    setWatchlistByProfile(updatedMap);

    try {
      localStorage.setItem(
        `netstream_live_tmdb_${user.uid}_watchlist`,
        JSON.stringify(updatedMap)
      );
    } catch {
      // ignore
    }

    // Sync to Firestore if signed in with a verified Firebase account
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const uid = auth.currentUser.uid;
      const safeItemId = `${currentProfileId}_${item.id}`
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
            title: item.title.slice(0, 200),
            mediaType: item.mediaType === 'tv' ? 'series' : 'movie',
            imdbId: (item.imdbId || `tmdb_${item.tmdbId}`).slice(0, 32),
            tmdbId: String(item.tmdbId).slice(0, 32),
            addedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }
  };

  const handleToggleLike = (item: TmdbMediaItem) => {
    if (!user) {
      setPendingPlayItem(item);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    const existing = likesByProfile[currentProfileId] || [];
    const isLiked = existing.includes(item.id);
    const updatedList = isLiked
      ? existing.filter((id) => id !== item.id)
      : [item.id, ...existing];
    const updatedMap = {
      ...likesByProfile,
      [currentProfileId]: updatedList,
    };
    setLikesByProfile(updatedMap);
    try {
      localStorage.setItem(
        `netstream_live_tmdb_${user.uid}_likes`,
        JSON.stringify(updatedMap)
      );
    } catch {
      // ignore
    }
  };

  const recordContinueWatching = (item: TmdbMediaItem, profileIdOverride?: string) => {
    if (!user) return;
    const pid = profileIdOverride || currentProfileId;
    const existing = continueByProfile[pid] || [];
    const prevEntry = existing.find((e) => e.item.id === item.id);
    const nextProgress = prevEntry
      ? Math.min(95, prevEntry.progressPercent + 15)
      : 30;

    const updatedEntries: ContinueWatchingEntry[] = [
      { item, watchedAt: Date.now(), progressPercent: nextProgress },
      ...existing.filter((e) => e.item.id !== item.id),
    ].slice(0, 12);

    const updatedMap = {
      ...continueByProfile,
      [pid]: updatedEntries,
    };
    setContinueByProfile(updatedMap);
    try {
      localStorage.setItem(
        `netstream_live_tmdb_${user.uid}_continue`,
        JSON.stringify(updatedMap)
      );
    } catch {
      // ignore
    }
  };

  const handleLaunchPlayer = (
    item: TmdbMediaItem,
    tab: PlayerServerTab = 'vidsrc',
    season = 1,
    episode = 1,
    profileIdOverride?: string
  ) => {
    if (!user) {
      setPendingPlayItem(item);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    recordContinueWatching(item, profileIdOverride);
    setMoreInfoItem(null);
    setActivePlayerTab(tab);
    setActivePlayerSeason(season);
    setActivePlayerEpisode(episode);
    setActivePlayerItem(item);
  };

  const handleOpenMoreInfo = (item: TmdbMediaItem) => {
    if (!user) {
      setPendingPlayItem(item);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    setMoreInfoItem(item);
  };

  const handleAuthSuccess = (authenticatedUser: AppUserProfile) => {
    setUser(authenticatedUser);
    setAuthModalOpen(false);
    setShowProfileGate(true);
  };

  const handleSignOut = async () => {
    if (user) {
      sessionStorage.removeItem(`netstream_live_tmdb_${user.uid}_active_profile_id`);
    }
    await signOutAccount();
    setUser(null);
    setActiveProfile(null);
    setProfileMenuOpen(false);
    setActiveNav('home');
  };

  // Filter items for Kids profile if active
  const filterByKids = useCallback(
    (list: TmdbMediaItem[]) =>
      activeProfile?.isKids ? list.filter((i) => i.isKidsFriendly) : list,
    [activeProfile?.isKids]
  );

  const top10Trending = useMemo(
    () => filterByKids(sections.trendingAllDay).slice(0, 10),
    [sections.trendingAllDay, filterByKids]
  );
  const popularMoviesRow = useMemo(
    () => filterByKids(sections.popularMovies),
    [sections.popularMovies, filterByKids]
  );
  const topRatedMoviesRow = useMemo(
    () => filterByKids(sections.topRatedMovies),
    [sections.topRatedMovies, filterByKids]
  );
  const popularTvRow = useMemo(
    () => filterByKids(sections.popularTv),
    [sections.popularTv, filterByKids]
  );
  const actionSciFiRow = useMemo(
    () => filterByKids(sections.actionSciFiMovies),
    [sections.actionSciFiMovies, filterByKids]
  );
  const horrorMysteryRow = useMemo(
    () => filterByKids(sections.horrorMysteryMovies),
    [sections.horrorMysteryMovies, filterByKids]
  );
  const profileAllItems = useMemo(
    () => filterByKids(sections.allItems),
    [sections.allItems, filterByKids]
  );

  const spotlightItem: TmdbMediaItem | null = useMemo(
    () => top10Trending[0] || profileAllItems[0] || null,
    [top10Trending, profileAllItems]
  );

  const continueWatchingItems = useMemo(
    () => filterByKids(currentContinueEntries.map((e) => e.item)),
    [currentContinueEntries, filterByKids]
  );

  const continueProgressMap = useMemo(
    () =>
      Object.fromEntries(
        currentContinueEntries.map((e) => [e.item.id, e.progressPercent])
      ),
    [currentContinueEntries]
  );

  const myListItems = useMemo(
    () => filterByKids(currentWatchlistItems),
    [currentWatchlistItems, filterByKids]
  );

  const allGenres = useMemo(() => {
    const set = new Set<string>(['All']);
    profileAllItems.forEach((i) => i.genres.forEach((g) => set.add(g)));
    return Array.from(set);
  }, [profileAllItems]);

  const displayedGridItems = useMemo(() => {
    if (activeNav === 'mylist' && !searchQuery.trim()) {
      return myListItems.filter(
        (item) => selectedGenre === 'All' || item.genres.includes(selectedGenre)
      );
    }
    const baseList = searchQuery.trim() ? filterByKids(searchResults) : profileAllItems;
    return baseList.filter((item) => {
      if (activeNav === 'movies' && item.mediaType !== 'movie') return false;
      if (activeNav === 'tv' && item.mediaType !== 'tv') return false;
      if (activeNav === 'top10' && !top10Trending.some((t) => t.id === item.id))
        return false;
      if (selectedGenre !== 'All' && !item.genres.includes(selectedGenre)) return false;
      return true;
    });
  }, [
    searchQuery,
    searchResults,
    profileAllItems,
    myListItems,
    activeNav,
    top10Trending,
    selectedGenre,
    filterByKids,
  ]);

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
      {/* Sticky Glassmorphic Top Navbar — Strict 3-Zone Top Bar Contract */}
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
              { id: 'tv', label: 'TV Series' },
              { id: 'top10', label: 'Top 10' },
              { id: 'mylist', label: 'My List' },
            ] as { id: NavTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (!user) {
                  setPendingPlayItem(null);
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
                setPendingPlayItem(null);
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

      {/* Catalog Error Banner if offline */}
      {catalogError && (
        <div className="px-6 lg:px-12 py-3 bg-[#E50914]/15 border-b border-[#E50914]/40 flex items-center justify-between gap-4 text-xs text-red-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#E50914] shrink-0" />
            <span>TMDB API v3 Notice: {catalogError}</span>
          </div>
          <button
            type="button"
            onClick={loadLiveTmdbCatalog}
            className="px-3 py-1 rounded bg-[#E50914] text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            Retry TMDB Sync
          </button>
        </div>
      )}

      {/* LANDING PREVIEW (Before Authentication) */}
      {!user ? (
        <main className="flex-1">
          {/* Cinematic Hero Showcase using Live TMDB Spotlight Backdrop */}
          <section className="relative min-h-[560px] lg:min-h-[640px] flex items-center overflow-hidden border-b border-neutral-900 bg-[#0d0d0d]">
            {spotlightItem?.backdropUrl && (
              <img
                src={spotlightItem.backdropUrl}
                alt={spotlightItem.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-black/75 to-black/60" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/80 to-transparent" />

            <div className="relative z-10 max-w-5xl mx-auto px-6 lg:px-12 py-20 w-full">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#E50914] mb-3">
                NETSTREAM · LIVE TMDB API V3 STREAMING EXPERIENCE
              </p>
              <h1
                className="font-display text-5xl sm:text-6xl lg:text-7xl text-white tracking-wide max-w-3xl leading-[1.02]"
                style={{ textWrap: 'balance' }}
              >
                Unlimited Movies, Prestige TV Series &amp; Official Trailers.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-neutral-300 max-w-2xl leading-relaxed">
                Stream real-time trending movies and TV shows fetched directly from TMDB API v3
                with official YouTube trailers, Server 1 (VidSrc), and Server 2 (2Embed).
              </p>

              {/* Email/Password Get Started Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setPendingPlayItem(null);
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
                <span>100% Live TMDB API v3 Catalog</span>
                <span aria-hidden="true">·</span>
                <span>Official YouTube Trailers + VidSrc &amp; 2Embed</span>
                <span aria-hidden="true">·</span>
                <span>Up to 4 &ldquo;Who&apos;s Watching?&rdquo; Profiles</span>
              </div>
            </div>
          </section>

          {/* Top 10 Today Preview Row (Live /trending/all/day) */}
          <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-12 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl tracking-wide text-white">
                  Top 10 Trending on NetStream Today (Live TMDB /trending/all/day)
                </h2>
                <p className="text-sm text-neutral-400 mt-1">
                  Select any live trending movie or TV series below to sign in with Firebase Email
                  &amp; Password and launch the player.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingPlayItem(null);
                  setAuthModalMode('signin');
                  setAuthModalOpen(true);
                }}
                className="px-4 py-2 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-white flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-[#E50914]" />
                <span>Sign In to Unlock Full Catalog</span>
              </button>
            </div>

            {catalogLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
                {Array.from({ length: 10 }, (_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[3/4] rounded-md bg-neutral-900 border border-neutral-800 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
                {top10Trending.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => handleLaunchPlayer(item)}
                    className="group relative rounded-md overflow-hidden bg-[#181818] border border-neutral-800 hover:border-[#E50914] transition-transform duration-200 hover:-translate-y-1 cursor-pointer flex flex-col"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900">
                      <ResilientPoster
                        src={item.posterUrl}
                        alt={item.title}
                        title={item.title}
                        subtitle={`TMDB ${item.tmdbId}`}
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
                          <span>Sign In to Watch</span>
                        </div>
                      </div>

                      <div className="absolute bottom-2.5 left-3 right-3">
                        <h3 className="text-sm font-semibold text-white truncate">{item.title}</h3>
                        <div className="flex items-center gap-1.5 text-[11px] text-neutral-300 mt-0.5 font-mono-code">
                          <span>{item.releaseYear}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.mediaType.toUpperCase()}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">{item.matchScore}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
          {/* Full-Bleed Hero Spotlight (Live /trending/all/day) */}
          {spotlightItem && (
            <section className="relative min-h-[480px] lg:min-h-[560px] flex items-end overflow-hidden border-b border-neutral-900 bg-[#0d0d0d]">
              {spotlightItem.backdropUrl && (
                <img
                  src={spotlightItem.backdropUrl}
                  alt={spotlightItem.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/60 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/80 to-transparent" />

              <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-12 pb-12 pt-24 w-full">
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300 font-mono-code mb-2">
                  <span className="text-[#E50914] font-semibold">NETSTREAM LIVE SPOTLIGHT</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-semibold">
                    {spotlightItem.matchScore}% Match
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{spotlightItem.releaseYear}</span>
                  <span aria-hidden="true">·</span>
                  <span>{spotlightItem.maturityRating}</span>
                  <span aria-hidden="true">·</span>
                  <span>★ {spotlightItem.voteAverage.toFixed(1)}</span>
                  <span aria-hidden="true">·</span>
                  <span>TMDB {spotlightItem.tmdbId}</span>
                </div>

                <h1
                  className="font-display text-5xl sm:text-6xl lg:text-7xl text-white tracking-wide max-w-3xl leading-none"
                  style={{ textWrap: 'balance' }}
                >
                  {spotlightItem.title}
                </h1>

                <p className="mt-3 text-sm sm:text-base text-neutral-200 max-w-2xl leading-relaxed line-clamp-3">
                  {spotlightItem.overview}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleLaunchPlayer(spotlightItem, 'vidsrc')}
                    className="px-6 py-3 rounded bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Stream</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLaunchPlayer(spotlightItem, 'trailer')}
                    className="px-5 py-3 rounded bg-[#E50914] hover:bg-[#f6121d] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Youtube className="w-4 h-4" />
                    <span>Official Trailer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenMoreInfo(spotlightItem)}
                    className="px-5 py-3 rounded bg-neutral-800/90 hover:bg-neutral-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Info className="w-4 h-4" />
                    <span>More Info</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleWatchlist(spotlightItem)}
                    className="px-4 py-3 rounded bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {currentWatchlistIds.includes(spotlightItem.id) ? (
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
          )}

          {/* Live Multi-Search (/search/multi?query={query}) & Genre Filters */}
          <section className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-7 pb-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800/80">
              <div className="relative w-full lg:w-96">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Live TMDB multi-search (/search/multi)..."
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
                  {profileAllItems.length} Live TMDB Titles Loaded
                </span>
              </div>
            </div>
          </section>

          {/* Filtered Search / Tab View OR Full Multi-Row Netflix Home */}
          {searchQuery.trim() || selectedGenre !== 'All' || activeNav !== 'home' ? (
            <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-3xl tracking-wide text-white">
                  {searchQuery.trim()
                    ? `TMDB Multi-Search Results for "${searchQuery}"`
                    : activeNav === 'top10'
                      ? 'Top 10 Trending Today (/trending/all/day)'
                      : activeNav === 'movies'
                        ? 'Feature Movies (/movie/popular)'
                        : activeNav === 'tv'
                          ? 'Popular TV Series (/tv/popular)'
                          : `My List for ${activeProfile?.name}`}{' '}
                  ({displayedGridItems.length})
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

              {isSearching ? (
                <div className="p-12 text-center text-sm text-neutral-400 font-mono-code">
                  Querying /search/multi?query={encodeURIComponent(searchQuery)}...
                </div>
              ) : displayedGridItems.length === 0 ? (
                <div className="p-12 rounded-md bg-[#181818] border border-neutral-800 text-center space-y-3">
                  <p className="text-base font-medium text-white">
                    No movies or TV shows matched your current filter.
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
                  {displayedGridItems.map((item, idx) => (
                    <NetflixMediaCard
                      key={item.id}
                      item={item}
                      rankBadge={activeNav === 'top10' ? idx + 1 : undefined}
                      isInWatchlist={currentWatchlistIds.includes(item.id)}
                      isLiked={currentLikedIds.includes(item.id)}
                      onPlay={() => handleLaunchPlayer(item, 'vidsrc')}
                      onToggleWatchlist={() => handleToggleWatchlist(item)}
                      onToggleLike={() => handleToggleLike(item)}
                      onMoreInfo={() => handleOpenMoreInfo(item)}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : catalogLoading ? (
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-8 space-y-8">
              {[1, 2, 3].map((rowIdx) => (
                <div key={rowIdx} className="space-y-3">
                  <div className="h-7 w-64 rounded bg-neutral-900 animate-pulse" />
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {Array.from({ length: 5 }, (_, i) => (
                      <div
                        key={i}
                        className="aspect-[3/4] rounded-md bg-neutral-900 border border-neutral-800 animate-pulse"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* ALL REQUESTED LIVE TMDB API V3 HORIZONTAL NETFLIX ROWS */
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6 space-y-10">
              {/* Continue Watching for {ProfileName} */}
              {continueWatchingItems.length > 0 && (
                <NetflixHorizontalRow
                  title={`Continue Watching for ${activeProfile?.name || 'You'}`}
                  subtitle="Persisted automatically per viewer profile"
                  items={continueWatchingItems}
                  progressByItemId={continueProgressMap}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 1. Hero Spotlight & Top 10 Today: /trending/all/day */}
              <NetflixHorizontalRow
                title="Top 10 on NetStream Today"
                subtitle="Live TMDB v3 /trending/all/day"
                items={top10Trending}
                showTop10Rank
                watchlistIds={currentWatchlistIds}
                likedIds={currentLikedIds}
                onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
                onToggleWatchlist={handleToggleWatchlist}
                onToggleLike={handleToggleLike}
                onMoreInfo={handleOpenMoreInfo}
              />

              {/* 2. Popular Movies: /movie/popular */}
              <NetflixHorizontalRow
                title="Popular Movies"
                subtitle="Live TMDB v3 /movie/popular"
                items={popularMoviesRow}
                watchlistIds={currentWatchlistIds}
                likedIds={currentLikedIds}
                onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
                onToggleWatchlist={handleToggleWatchlist}
                onToggleLike={handleToggleLike}
                onMoreInfo={handleOpenMoreInfo}
              />

              {/* 3. Popular TV Series: /tv/popular */}
              <NetflixHorizontalRow
                title="Popular TV Series"
                subtitle="Live TMDB v3 /tv/popular · Includes Season & Episode Selector"
                items={popularTvRow}
                watchlistIds={currentWatchlistIds}
                likedIds={currentLikedIds}
                onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
                onToggleWatchlist={handleToggleWatchlist}
                onToggleLike={handleToggleLike}
                onMoreInfo={handleOpenMoreInfo}
              />

              {/* 4. Top Rated Movies: /movie/top_rated */}
              <NetflixHorizontalRow
                title="Top Rated Movies"
                subtitle="Live TMDB v3 /movie/top_rated"
                items={topRatedMoviesRow}
                watchlistIds={currentWatchlistIds}
                likedIds={currentLikedIds}
                onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
                onToggleWatchlist={handleToggleWatchlist}
                onToggleLike={handleToggleLike}
                onMoreInfo={handleOpenMoreInfo}
              />

              {/* 5. Action & Sci-Fi Movies: /discover/movie?with_genres=28,878 */}
              {actionSciFiRow.length > 0 && (
                <NetflixHorizontalRow
                  title="Action & Sci-Fi Blockbusters"
                  subtitle="Live TMDB v3 /discover/movie?with_genres=28,878"
                  items={actionSciFiRow}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* 6. Horror & Mystery: /discover/movie?with_genres=27,9648 */}
              {horrorMysteryRow.length > 0 && (
                <NetflixHorizontalRow
                  title="Horror & Mystery"
                  subtitle="Live TMDB v3 /discover/movie?with_genres=27,9648"
                  items={horrorMysteryRow}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLike={handleToggleLike}
                  onMoreInfo={handleOpenMoreInfo}
                />
              )}

              {/* My List */}
              {myListItems.length > 0 && (
                <NetflixHorizontalRow
                  title={`My List (${activeProfile?.name})`}
                  subtitle="Saved to your viewer profile"
                  items={myListItems}
                  watchlistIds={currentWatchlistIds}
                  likedIds={currentLikedIds}
                  onPlay={(item) => handleLaunchPlayer(item, 'vidsrc')}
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
              Powered by Firebase Auth &amp; Live TMDB API v3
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
        pendingTitle={pendingPlayItem}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingPlayItem(null);
        }}
        onSuccess={handleAuthSuccess}
      />

      {/* "More Info" Detail Modal (fetches /movie/{id} or /tv/{id} with append_to_response=external_ids,videos,similar) */}
      <MoreInfoModal
        item={moreInfoItem}
        allItems={profileAllItems}
        isInWatchlist={moreInfoItem ? currentWatchlistIds.includes(moreInfoItem.id) : false}
        isLiked={moreInfoItem ? currentLikedIds.includes(moreInfoItem.id) : false}
        onPlay={(item, mode = 'vidsrc', s = 1, e = 1) =>
          handleLaunchPlayer(item, mode, s, e)
        }
        onToggleWatchlist={handleToggleWatchlist}
        onToggleLike={handleToggleLike}
        onSelectRelated={(item) => setMoreInfoItem(item)}
        onClose={() => setMoreInfoItem(null)}
      />

      {/* Clean Player Modal (Official Trailer + Server 1 VidSrc + Server 2 2Embed) */}
      <StreamPlayerModal
        item={activePlayerItem}
        initialServerTab={activePlayerTab}
        initialSeason={activePlayerSeason}
        initialEpisode={activePlayerEpisode}
        isInWatchlist={
          activePlayerItem ? currentWatchlistIds.includes(activePlayerItem.id) : false
        }
        isLiked={activePlayerItem ? currentLikedIds.includes(activePlayerItem.id) : false}
        onToggleWatchlist={handleToggleWatchlist}
        onToggleLike={handleToggleLike}
        onClose={() => setActivePlayerItem(null)}
      />
    </div>
  );
}

interface NetflixHorizontalRowProps {
  title: string;
  subtitle?: string;
  items: TmdbMediaItem[];
  showTop10Rank?: boolean;
  progressByItemId?: Record<string, number>;
  watchlistIds: string[];
  likedIds: string[];
  onPlay: (item: TmdbMediaItem) => void;
  onToggleWatchlist: (item: TmdbMediaItem) => void;
  onToggleLike: (item: TmdbMediaItem) => void;
  onMoreInfo: (item: TmdbMediaItem) => void;
}

const NetflixHorizontalRow: React.FC<NetflixHorizontalRowProps> = ({
  title,
  subtitle,
  items,
  showTop10Rank = false,
  progressByItemId,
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
        <button
          type="button"
          onClick={() => scrollRow('left')}
          aria-label={`Scroll ${title} left`}
          className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-20 w-10 h-28 rounded-r bg-black/75 hover:bg-[#E50914] text-white items-center justify-center opacity-0 group-hover/row:opacity-100 transition-opacity cursor-pointer shadow-xl"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div
          ref={rowRef}
          className="flex items-stretch gap-4 overflow-x-auto no-scrollbar pb-2 pt-1 scroll-smooth"
        >
          {items.map((item, idx) => (
            <div key={item.id} className="w-52 sm:w-60 shrink-0">
              <NetflixMediaCard
                item={item}
                rankBadge={showTop10Rank ? idx + 1 : undefined}
                progressPercent={progressByItemId?.[item.id]}
                isInWatchlist={watchlistIds.includes(item.id)}
                isLiked={likedIds.includes(item.id)}
                onPlay={() => onPlay(item)}
                onToggleWatchlist={() => onToggleWatchlist(item)}
                onToggleLike={() => onToggleLike(item)}
                onMoreInfo={() => onMoreInfo(item)}
              />
            </div>
          ))}
        </div>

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

interface NetflixMediaCardProps {
  item: TmdbMediaItem;
  rankBadge?: number;
  progressPercent?: number;
  isInWatchlist: boolean;
  isLiked: boolean;
  onPlay: () => void;
  onToggleWatchlist: () => void;
  onToggleLike: () => void;
  onMoreInfo: () => void;
}

const NetflixMediaCard: React.FC<NetflixMediaCardProps> = ({
  item,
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
      <div
        onClick={onPlay}
        className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900 cursor-pointer"
      >
        <ResilientPoster
          src={item.posterUrl}
          alt={item.title}
          title={item.title}
          subtitle={`TMDB ${item.tmdbId}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

        {rankBadge !== undefined && (
          <div
            className="absolute top-2 left-2.5 font-display text-5xl leading-none text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] select-none"
            style={{ WebkitTextStroke: '1.5px #E50914' }}
          >
            {rankBadge}
          </div>
        )}

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-2xl">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
        </div>

        <div className="absolute bottom-2.5 left-3 right-3">
          <h3 className="text-sm font-semibold text-white truncate">{item.title}</h3>
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-300 mt-0.5 font-mono-code">
            <span className="text-emerald-400 font-semibold">{item.matchScore}%</span>
            <span aria-hidden="true">·</span>
            <span>{item.releaseYear}</span>
            <span aria-hidden="true">·</span>
            <span>★ {item.voteAverage.toFixed(1)}</span>
          </div>
          <p className="text-[11px] text-neutral-400 truncate mt-0.5">
            {item.genres.slice(0, 3).join(' · ')}
          </p>
        </div>

        {progressPercent !== undefined && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-neutral-800">
            <div
              className="h-full bg-[#E50914]"
              style={{ width: `${Math.min(100, Math.max(10, progressPercent))}%` }}
            />
          </div>
        )}
      </div>

      <div className="p-2.5 bg-[#181818] border-t border-neutral-800/80 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPlay}
            aria-label={`Play ${item.title}`}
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
            aria-label={`Like ${item.title}`}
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
          aria-label={`More info about ${item.title}`}
          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] font-medium text-neutral-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Info className="w-3 h-3" />
          <span>More Info</span>
        </button>
      </div>
    </div>
  );
};

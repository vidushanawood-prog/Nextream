/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Plus,
  Check,
  Search,
  LogOut,
  User as UserIcon,
  Sliders,
  ChevronRight,
  Film,
  Tv,
  Sparkles,
  ExternalLink,
  Lock,
  Layers,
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
  collection,
  query,
  where,
  limit,
  getDocs,
  serverTimestamp,
  handleFirestoreError,
  OperationType,
  type AppUserProfile,
} from './firebase';
import {
  FALLBACK_CATALOG,
  STREAM_ENDPOINTS,
  HERO_BACKDROP_IMAGE,
  fetchPublicYtsCatalog,
  type CatalogItem,
} from './data/catalog';
import { ResilientPoster } from './components/ResilientPoster';
import { AuthModal } from './components/AuthModal';
import { StreamPlayerModal } from './components/StreamPlayerModal';

type NavSection = 'home' | 'movies' | 'series' | 'mylist' | 'endpoints';

export default function App() {
  // Authentication & Session State
  const [user, setUser] = useState<AppUserProfile | null>(() => getSavedLocalSession());
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [landingEmailInput, setLandingEmailInput] = useState<string>('');
  const [pendingPlayItem, setPendingPlayItem] = useState<CatalogItem | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);

  // Catalog & Filter State
  const [catalog, setCatalog] = useState<CatalogItem[]>(FALLBACK_CATALOG);
  const [liveYtsCount, setLiveYtsCount] = useState<number>(0);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  // Watchlist State (synced with Firestore when Firebase Auth is active, plus local storage backup)
  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('netstream_watchlist_ids_v1');
      return saved ? JSON.parse(saved) : ['movie-extraction-tt8385148', 'series-secret-invasion-tt13157618'];
    } catch {
      return ['movie-extraction-tt8385148'];
    }
  });

  // Active Streaming Player Modal State
  const [activePlayerItem, setActivePlayerItem] = useState<CatalogItem | null>(null);
  const [activePlayerEndpointId, setActivePlayerEndpointId] = useState<string | undefined>(
    undefined
  );

  // Listen to Firebase Auth state changes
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

  // Load Watchlist from Firestore when authenticated with a verified Firebase user
  useEffect(() => {
    if (!authReady || !auth.currentUser || !auth.currentUser.emailVerified) return;
    const uid = auth.currentUser.uid;
    const path = `users/${uid}/watchlist`;

    async function fetchCloudWatchlist() {
      try {
        const q = query(collection(db, path), where('userId', '==', uid), limit(50));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const ids = snap.docs.map((d) => d.data().mediaId as string);
          setWatchlistIds(ids);
        }
      } catch (err) {
        // Only surface permission errors if not an offline/unverified transient state
        console.warn('Cloud watchlist sync notice:', err);
      }
    }
    fetchCloudWatchlist();
  }, [authReady, user?.uid]);

  // Fetch public YTS catalog on mount and merge with curated fallback catalog
  useEffect(() => {
    let mounted = true;
    fetchPublicYtsCatalog().then(({ items, liveFetchedCount }) => {
      if (!mounted) return;
      setCatalog(items);
      setLiveYtsCount(liveFetchedCount);
      setCatalogLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist watchlist locally
  useEffect(() => {
    try {
      localStorage.setItem('netstream_watchlist_ids_v1', JSON.stringify(watchlistIds));
    } catch {
      // ignore storage errors
    }
  }, [watchlistIds]);

  const handleToggleWatchlist = async (item: CatalogItem) => {
    if (!user) {
      setPendingPlayItem(item);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }

    const exists = watchlistIds.includes(item.id);
    const updated = exists
      ? watchlistIds.filter((id) => id !== item.id)
      : [...watchlistIds, item.id];
    setWatchlistIds(updated);

    // If signed into Firebase with emailVerified, sync with Firestore
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const uid = auth.currentUser.uid;
      const safeItemId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
      const docPath = `users/${uid}/watchlist`;
      try {
        if (exists) {
          await deleteDoc(doc(db, docPath, safeItemId));
        } else {
          await setDoc(doc(db, docPath, safeItemId), {
            userId: uid,
            mediaId: safeItemId,
            title: item.title.slice(0, 200),
            mediaType: item.mediaType,
            imdbId: item.imdbId.slice(0, 32),
            tmdbId: item.tmdbId.slice(0, 32),
            addedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }
  };

  /**
   * Core access gate: When a user clicks to play a movie/episode or open a stream,
   * require Firebase Email/Password authentication first if they are not signed in.
   */
  const handleSelectTitleToPlay = (item: CatalogItem, preferredEndpointId?: string) => {
    if (!user) {
      setPendingPlayItem(item);
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    setActivePlayerEndpointId(preferredEndpointId);
    setActivePlayerItem(item);
  };

  const handleEnterMemberCatalog = (mode: 'signin' | 'signup') => {
    setPendingPlayItem(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser: AppUserProfile) => {
    setUser(authenticatedUser);
    setAuthModalOpen(false);
    if (pendingPlayItem) {
      setActivePlayerItem(pendingPlayItem);
      setPendingPlayItem(null);
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setUser(null);
    setProfileMenuOpen(false);
    setActiveNav('home');
  };

  // Featured hero item
  const featuredItem = catalog[0] || FALLBACK_CATALOG[0];

  // Available genres across catalog
  const allGenres = useMemo(() => {
    const set = new Set<string>(['All']);
    catalog.forEach((item) => item.genres.forEach((g) => set.add(g)));
    return Array.from(set).slice(0, 9);
  }, [catalog]);

  // Filtered catalog items
  const filteredCatalog = useMemo(() => {
    return catalog.filter((item) => {
      if (activeNav === 'movies' && item.mediaType !== 'movie') return false;
      if (activeNav === 'series' && item.mediaType !== 'series') return false;
      if (activeNav === 'mylist' && !watchlistIds.includes(item.id)) return false;
      if (selectedGenre !== 'All' && !item.genres.includes(selectedGenre)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchImdb = item.imdbId.toLowerCase().includes(q);
        const matchTmdb = item.tmdbId.toLowerCase().includes(q);
        const matchGenre = item.genres.some((g) => g.toLowerCase().includes(q));
        return matchTitle || matchImdb || matchTmdb || matchGenre;
      }
      return true;
    });
  }, [catalog, activeNav, watchlistIds, selectedGenre, searchQuery]);

  const curatedMovies = useMemo(
    () => catalog.filter((i) => i.mediaType === 'movie' && i.source === 'curated'),
    [catalog]
  );
  const curatedSeries = useMemo(
    () => catalog.filter((i) => i.mediaType === 'series'),
    [catalog]
  );
  const ytsMovies = useMemo(
    () => catalog.filter((i) => i.source === 'yts'),
    [catalog]
  );
  const watchlistItems = useMemo(
    () => catalog.filter((i) => watchlistIds.includes(i.id)),
    [catalog, watchlistIds]
  );

  return (
    <div className="min-h-screen bg-[#141414] text-[#F5F5F5] flex flex-col">
      {/* Top Navigation Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-8 px-6 lg:px-12 py-4 bg-[#141414]/95 backdrop-blur-md border-b border-neutral-900">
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
          <button
            type="button"
            onClick={() => setActiveNav('home')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'home'
                ? 'text-white underline decoration-[#E50914] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                handleEnterMemberCatalog('signin');
                return;
              }
              setActiveNav('movies');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'movies'
                ? 'text-white underline decoration-[#E50914] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            Movies
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                handleEnterMemberCatalog('signin');
                return;
              }
              setActiveNav('series');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'series'
                ? 'text-white underline decoration-[#E50914] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            TV Shows
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                handleEnterMemberCatalog('signin');
                return;
              }
              setActiveNav('mylist');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'mylist'
                ? 'text-white underline decoration-[#E50914] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            My List
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                handleEnterMemberCatalog('signin');
                return;
              }
              setActiveNav('endpoints');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'endpoints'
                ? 'text-white underline decoration-[#E50914] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            Endpoint Lab
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action (Sign In button when logged out, Active Profile Badge menu when logged in) */}
        <div className="relative shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={() => handleEnterMemberCatalog('signin')}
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
                <span className="w-6 h-6 rounded bg-[#E50914] text-white font-semibold flex items-center justify-center text-xs uppercase">
                  {user.displayName.charAt(0)}
                </span>
                <span className="max-w-[140px] truncate">{user.displayName}</span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-md bg-[#181818] border border-neutral-800 shadow-2xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-neutral-800">
                    <p className="text-xs font-semibold text-white truncate">{user.displayName}</p>
                    <p className="text-[11px] text-neutral-400 truncate">{user.email}</p>
                    <p className="text-[10px] text-neutral-500 mt-1 font-mono-code">
                      Auth: {user.authMode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveNav('mylist');
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white flex items-center gap-2 cursor-pointer"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>My Watchlist ({watchlistIds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveNav('endpoints');
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white flex items-center gap-2 cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>12-Endpoint Player Lab</span>
                  </button>
                  <div className="my-1 border-t border-neutral-800" />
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

      {/* Optional Firebase Console Provider Notice Banner if using fallback session */}
      {user?.consoleProviderNotice && (
        <div className="px-6 lg:px-12 py-2.5 bg-neutral-900 border-b border-neutral-800 text-xs text-neutral-300 flex flex-wrap items-center justify-between gap-2">
          <span>{user.consoleProviderNotice}</span>
          <span className="text-neutral-400 font-mono-code text-[11px]">
            Active Member: {user.email}
          </span>
        </div>
      )}

      {/* VIEW 1: Rich Netflix-Style Landing Preview (When User Is Not Signed In) */}
      {!user ? (
        <main className="flex-1">
          {/* Cinematic Hero Showcase */}
          <section className="relative min-h-[560px] lg:min-h-[640px] flex items-center overflow-hidden border-b border-neutral-900">
            <img
              src={HERO_BACKDROP_IMAGE}
              alt="NetStream Cinematic Backdrop"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-black/70 to-black/60" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/75 to-transparent" />

            <div className="relative z-10 max-w-5xl mx-auto px-6 lg:px-12 py-20 w-full">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#E50914] mb-3">
                NETSTREAM ORIGINAL STREAMING ARCHITECTURE
              </p>
              <h1
                className="font-display text-5xl sm:text-6xl lg:text-7xl text-white tracking-wide max-w-3xl leading-[1.02]"
                style={{ textWrap: 'balance' }}
              >
                Unlimited Movies, Prestige TV Series &amp; Instant Multi-Server Streaming.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-neutral-300 max-w-2xl leading-relaxed">
                Stream feature films and episodic series dynamically by IMDB ID or TMDB ID across
                SE Player, MultiEmbed DirectStream, and MultiEmbed Standard servers.
              </p>

              {/* Email & Password Get Started Bar */}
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
                    className="flex-1 px-4 py-3.5 rounded bg-black/75 border border-neutral-700 text-sm text-white placeholder-neutral-400 focus:outline-none focus:border-[#E50914]"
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
                <span>Firebase Email &amp; Password Auth</span>
                <span aria-hidden="true">·</span>
                <span>12 Dynamic Player Endpoints</span>
                <span aria-hidden="true">·</span>
                <span>Live YTS Public Catalog + Curated Series</span>
              </div>
            </div>
          </section>

          {/* Trending & Popular Title Preview Cards (Clicking prompts Firebase Auth before playing) */}
          <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-12 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl tracking-wide text-white">
                  Trending Now · Member Preview Catalog
                </h2>
                <p className="text-sm text-neutral-400 mt-1">
                  Select any movie or episode below to sign in with Firebase Email &amp; Password
                  and launch the 16:9 multi-server embed player.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleEnterMemberCatalog('signin')}
                className="px-4 py-2 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-white flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-[#E50914]" />
                <span>Unlock Full Catalog ({catalog.length} Titles)</span>
              </button>
            </div>

            {/* Horizontal Preview Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
              {catalog.slice(0, 10).map((item, idx) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectTitleToPlay(item)}
                  className="group relative rounded-md overflow-hidden bg-[#1b1b1b] border border-neutral-800/80 hover:border-[#E50914] transition-transform duration-200 hover:-translate-y-1 cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900">
                    <ResilientPoster
                      src={item.posterUrl}
                      alt={item.title}
                      title={item.title}
                      subtitle={item.imdbId}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

                    {/* Top Editorial Rank Number */}
                    <div className="absolute top-2.5 left-3 font-display text-2xl text-white/90 drop-shadow">
                      {String(idx + 1).padStart(2, '0')}
                    </div>

                    {/* Hover Play Trigger */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="px-3.5 py-2 rounded bg-[#E50914] text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg">
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Sign In to Play</span>
                      </div>
                    </div>

                    <div className="absolute bottom-2.5 left-3 right-3">
                      <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                      <div className="flex items-center gap-1.5 text-[11px] text-neutral-300 mt-0.5 font-mono-code">
                        <span>{item.year}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.mediaType === 'series' ? 'TV Series' : 'Movie'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.imdbId}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Feature Highlights — Asymmetric Bento Grid */}
          <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-12 border-t border-neutral-900">
            <h2 className="font-display text-3xl tracking-wide text-white mb-6">
              Engineered for Multi-Endpoint Streaming
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 p-6 rounded-md bg-[#181818] border border-neutral-800 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#E50914] mb-1">
                    01. All 12 Requested Player Endpoints Built In
                  </p>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Dynamic IMDB &amp; TMDB Server Switching
                  </h3>
                  <p className="text-sm text-neutral-300 leading-relaxed max-w-2xl">
                    Switch seamlessly between SE Player (<code className="font-mono-code">se_player.php</code>),
                    MultiEmbed DirectStream (<code className="font-mono-code">directstream.php</code>), and
                    MultiEmbed Standard (<code className="font-mono-code">multiembed.mov</code>) for both
                    Movies and TV Episodes using either IMDB IDs or TMDB IDs.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-neutral-800 flex flex-wrap items-center gap-3 text-xs text-neutral-400 font-mono-code">
                  <span>tt8385148</span>
                  <span aria-hidden="true">·</span>
                  <span>522931&amp;tmdb=1</span>
                  <span aria-hidden="true">·</span>
                  <span>tt2861424&amp;s=5&amp;e=5</span>
                  <span aria-hidden="true">·</span>
                  <span>114472&amp;tmdb=1&amp;s=1&amp;e=2</span>
                </div>
              </div>

              <div className="p-6 rounded-md bg-[#181818] border border-neutral-800 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#E50914] mb-1">
                    02. Live Parameter Override Bar
                  </p>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Test Any Custom IMDB / TMDB ID
                  </h3>
                  <p className="text-sm text-neutral-300 leading-relaxed">
                    Override <code className="font-mono-code">imdbId</code>,{' '}
                    <code className="font-mono-code">tmdbId</code>, Season (<code className="font-mono-code">s</code>),
                    Episode (<code className="font-mono-code">e</code>), or custom SE Player host directly
                    inside the player modal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleEnterMemberCatalog('signup')}
                  className="mt-5 py-2.5 px-4 rounded bg-[#E50914] hover:bg-[#f6121d] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
                >
                  Create Account to Launch Player
                </button>
              </div>
            </div>
          </section>
        </main>
      ) : (
        /* VIEW 2: Authenticated Full Netflix Member Streaming Experience */
        <main className="flex-1">
          {/* Featured Member Hero Banner (shown on Home / Movies / Series tabs) */}
          {activeNav !== 'endpoints' && (
            <section className="relative min-h-[460px] lg:min-h-[540px] flex items-end overflow-hidden border-b border-neutral-900">
              <img
                src={featuredItem.backdropUrl || HERO_BACKDROP_IMAGE}
                alt={featuredItem.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/60 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/75 to-transparent" />

              <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-12 pb-12 pt-24 w-full">
                <div className="flex items-center gap-2 text-xs text-neutral-300 font-mono-code mb-2">
                  <span className="text-[#E50914] font-semibold">NETSTREAM FEATURED</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredItem.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredItem.maturity}</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredItem.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>IMDB {featuredItem.imdbId}</span>
                  <span aria-hidden="true">·</span>
                  <span>TMDB {featuredItem.tmdbId}</span>
                </div>

                <h1
                  className="font-display text-5xl sm:text-6xl lg:text-7xl text-white tracking-wide max-w-3xl leading-none"
                  style={{ textWrap: 'balance' }}
                >
                  {featuredItem.title}
                </h1>

                <p className="mt-3 text-sm sm:text-base text-neutral-300 max-w-2xl leading-relaxed">
                  {featuredItem.overview}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectTitleToPlay(featuredItem)}
                    className="px-6 py-3 rounded bg-[#E50914] hover:bg-[#f6121d] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Stream</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleSelectTitleToPlay(featuredItem, 'se-movie-imdb')
                    }
                    className="px-5 py-3 rounded bg-neutral-800/90 hover:bg-neutral-700 text-white text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sliders className="w-4 h-4 text-[#E50914]" />
                    <span>Switch 12 Server Endpoints</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleWatchlist(featuredItem)}
                    className="px-4 py-3 rounded bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {watchlistIds.includes(featuredItem.id) ? (
                      <>
                        <Check className="w-4 h-4 text-[#E50914]" />
                        <span>In My List</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>My List</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Member Workspace Toolbar: Search Bar, Category Filter Controls, and Live Catalog Status */}
          <section className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-8 pb-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800/80">
              {/* Search Input */}
              <div className="relative w-full lg:w-96">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, IMDB (tt8385148), or TMDB (522931)..."
                  className="w-full pl-10 pr-4 py-2 bg-[#1c1c1c] border border-neutral-800 rounded text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914]"
                />
              </div>

              {/* Interactive Genre Filter Buttons */}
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

              {/* Catalog Count & Quick Endpoint Lab Trigger */}
              <div className="flex items-center gap-4 text-xs text-neutral-400 shrink-0">
                <span className="font-mono-code">
                  {catalog.length} Titles ({liveYtsCount > 0 ? `${liveYtsCount} Live YTS` : 'Curated HD'})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setActiveNav(activeNav === 'endpoints' ? 'home' : 'endpoints')
                  }
                  className="px-3 py-1.5 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs text-white font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Layers className="w-3.5 h-3.5 text-[#E50914]" />
                  <span>{activeNav === 'endpoints' ? 'Back to Catalog' : '12-Endpoint Lab'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Dedicated 12-Endpoint Matrix View when "Endpoint Lab" is active */}
          {activeNav === 'endpoints' ? (
            <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl tracking-wide text-white">
                    Multi-Server Embed Endpoint Lab (All 12 Requested Endpoints)
                  </h2>
                  <p className="text-sm text-neutral-400 mt-1">
                    Click any endpoint card below to launch the interactive 16:9 embed player
                    pre-configured with that endpoint and its default sample fallback ID.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {STREAM_ENDPOINTS.map((ep, index) => {
                  const matchingItem =
                    catalog.find(
                      (c) =>
                        c.imdbId === ep.sampleImdbId || c.tmdbId === ep.sampleTmdbId
                    ) || featuredItem;

                  return (
                    <div
                      key={ep.id}
                      className="p-5 rounded-md bg-[#181818] border border-neutral-800 hover:border-[#E50914] transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                          <span className="font-mono-code text-[#E50914]">
                            {String(index + 1).padStart(2, '0')}. {ep.provider}
                          </span>
                          <span className="font-mono-code">
                            {ep.targetType.toUpperCase()} · {ep.idSystem}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-white">{ep.label}</h3>
                        <p className="mt-2 p-2.5 rounded bg-black/60 border border-neutral-800 text-xs text-emerald-400 font-mono-code break-all">
                          {ep.templateDisplay}
                        </p>
                        <p className="mt-2 text-xs text-neutral-400 font-mono-code">
                          Default sample fallback: <span className="text-neutral-200">{ep.sampleFallbackQuery}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-neutral-800">
                        <button
                          type="button"
                          onClick={() => handleSelectTitleToPlay(matchingItem, ep.id)}
                          className="flex-1 py-2 px-3 rounded bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Test in 16:9 Player</span>
                        </button>
                        <a
                          href={ep.buildUrl({
                            seHost: 'yourwebsite.com',
                            imdbId: ep.sampleImdbId || 'tt8385148',
                            tmdbId: ep.sampleTmdbId || '522931',
                            season: ep.sampleSeason || 1,
                            episode: ep.sampleEpisode || 1,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-3 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <span>New Tab</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : searchQuery.trim() || selectedGenre !== 'All' || activeNav !== 'home' ? (
            /* Filtered / Search / Specific Tab Grid */
            <section className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-2xl tracking-wide text-white">
                  {activeNav === 'movies'
                    ? 'Feature Movies'
                    : activeNav === 'series'
                      ? 'TV Series & Episodes'
                      : activeNav === 'mylist'
                        ? 'My Personal Watchlist'
                        : 'Catalog Results'}{' '}
                  ({filteredCatalog.length})
                </h2>
                {(searchQuery || selectedGenre !== 'All') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedGenre('All');
                    }}
                    className="text-xs text-[#E50914] hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              {filteredCatalog.length === 0 ? (
                <div className="p-12 rounded-md bg-[#181818] border border-neutral-800 text-center space-y-3">
                  <p className="text-base font-medium text-white">
                    No titles matched your current filter.
                  </p>
                  <p className="text-xs text-neutral-400">
                    You can still test any custom IMDB ID or TMDB ID directly inside the 12-Endpoint
                    Player modal.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectTitleToPlay(featuredItem)}
                    className="px-4 py-2 rounded bg-[#E50914] text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Custom ID Stream Player
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                  {filteredCatalog.map((item) => (
                    <CatalogCard
                      key={item.id}
                      item={item}
                      inWatchlist={watchlistIds.includes(item.id)}
                      onPlay={() => handleSelectTitleToPlay(item)}
                      onToggleWatchlist={() => handleToggleWatchlist(item)}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : (
            /* Standard Netflix Horizontal Category Rows on Home */
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6 space-y-11">
              <CatalogRow
                title="Blockbuster Movies · IMDB & TMDB Multi-Server Ready"
                subtitle="Includes sample fallbacks tt8385148 (522931) & tt6791350 (447365)"
                items={curatedMovies}
                watchlistIds={watchlistIds}
                onPlay={handleSelectTitleToPlay}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <CatalogRow
                title="Prestige TV Series · Season & Episode Picker Ready"
                subtitle="Includes sample fallbacks tt2861424 S5:E5 (60625) & tt13157618 S1:E2 (114472)"
                items={curatedSeries}
                watchlistIds={watchlistIds}
                onPlay={handleSelectTitleToPlay}
                onToggleWatchlist={handleToggleWatchlist}
              />

              {ytsMovies.length > 0 && (
                <CatalogRow
                  title="Popular Movies · Live YTS Public Catalog Feed"
                  subtitle="Fetched live from yts.mx/api/v2/list_movies.json with automatic IMDB ID binding"
                  items={ytsMovies}
                  watchlistIds={watchlistIds}
                  onPlay={handleSelectTitleToPlay}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              )}

              {watchlistItems.length > 0 && (
                <CatalogRow
                  title="My Personal Watchlist"
                  subtitle="Saved to your member profile"
                  items={watchlistItems}
                  watchlistIds={watchlistIds}
                  onPlay={handleSelectTitleToPlay}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              )}
            </div>
          )}
        </main>
      )}

      {/* Quiet Footer */}
      <footer className="mt-16 border-t border-neutral-900 bg-[#0f0f0f] py-10 px-6 lg:px-12 text-xs text-neutral-500">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="font-display text-xl text-[#E50914] tracking-wider mr-3">
              NETSTREAM
            </span>
            <span>Standalone Dark-Mode Movie &amp; TV Series Streaming Web Application</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-neutral-400">
            <button
              type="button"
              onClick={() => handleSelectTitleToPlay(featuredItem)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Launch Embed Player
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  handleEnterMemberCatalog('signin');
                } else {
                  setActiveNav('endpoints');
                }
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              12-Endpoint Matrix
            </button>
            <span aria-hidden="true">·</span>
            <span>Firebase Email/Password Auth</span>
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

      {/* Multi-Endpoint 16:9 Streaming Player Modal */}
      <StreamPlayerModal
        item={activePlayerItem}
        initialEndpointId={activePlayerEndpointId}
        isInWatchlist={activePlayerItem ? watchlistIds.includes(activePlayerItem.id) : false}
        onToggleWatchlist={handleToggleWatchlist}
        onClose={() => {
          setActivePlayerItem(null);
          setActivePlayerEndpointId(undefined);
        }}
      />
    </div>
  );
}

interface CatalogRowProps {
  title: string;
  subtitle?: string;
  items: CatalogItem[];
  watchlistIds: string[];
  onPlay: (item: CatalogItem) => void;
  onToggleWatchlist: (item: CatalogItem) => void;
}

const CatalogRow: React.FC<CatalogRowProps> = ({
  title,
  subtitle,
  items,
  watchlistIds,
  onPlay,
  onToggleWatchlist,
}) => {
  return (
    <section className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
        <h2 className="font-display text-2xl tracking-wide text-white">{title}</h2>
        {subtitle && <p className="text-xs text-neutral-400 font-mono-code">{subtitle}</p>}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        {items.slice(0, 10).map((item) => (
          <CatalogCard
            key={item.id}
            item={item}
            inWatchlist={watchlistIds.includes(item.id)}
            onPlay={() => onPlay(item)}
            onToggleWatchlist={() => onToggleWatchlist(item)}
          />
        ))}
      </div>
    </section>
  );
};

interface CatalogCardProps {
  item: CatalogItem;
  inWatchlist: boolean;
  onPlay: () => void;
  onToggleWatchlist: () => void;
}

const CatalogCard: React.FC<CatalogCardProps> = ({
  item,
  inWatchlist,
  onPlay,
  onToggleWatchlist,
}) => {
  return (
    <div className="group relative rounded-md overflow-hidden bg-[#181818] border border-neutral-800/90 hover:border-neutral-600 transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between">
      <div
        onClick={onPlay}
        className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900 cursor-pointer"
      >
        <ResilientPoster
          src={item.posterUrl}
          alt={item.title}
          title={item.title}
          subtitle={item.imdbId}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent opacity-75 group-hover:opacity-90 transition-opacity" />

        {/* Hover Play Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-xl">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
        </div>

        {/* Bottom Info Over Poster */}
        <div className="absolute bottom-2.5 left-3 right-3">
          <h3 className="text-sm font-semibold text-white truncate">{item.title}</h3>
          {/* Unboxed metadata with typographic separators */}
          <div className="flex items-center gap-1.5 text-[11px] text-neutral-300 mt-0.5 font-mono-code">
            <span>{item.year}</span>
            <span aria-hidden="true">·</span>
            <span>
              {item.mediaType === 'series'
                ? `S${item.defaultSeason || 1}:E${item.defaultEpisode || 1}`
                : item.duration}
            </span>
            <span aria-hidden="true">·</span>
            <span>★ {item.rating.toFixed(1)}</span>
          </div>
        </div>
      </div>

      {/* Card Footer Bar with IMDB/TMDB IDs and Quick Actions */}
      <div className="p-3 bg-[#181818] flex items-center justify-between gap-2">
        <div className="text-[11px] text-neutral-400 font-mono-code truncate">
          <span>{item.imdbId}</span>
          <span className="mx-1" aria-hidden="true">
            /
          </span>
          <span>TMDB {item.tmdbId}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleWatchlist}
            aria-label={inWatchlist ? 'Remove from My List' : 'Add to My List'}
            className="w-7 h-7 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            {inWatchlist ? (
              <Check className="w-3.5 h-3.5 text-[#E50914]" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onPlay}
            className="px-2.5 py-1 rounded bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Stream</span>
          </button>
        </div>
      </div>
    </div>
  );
};

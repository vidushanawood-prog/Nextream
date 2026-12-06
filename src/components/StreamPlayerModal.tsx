import React, { useState, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Play,
  ThumbsUp,
  Youtube,
  Server,
  Tv,
  Sliders,
} from 'lucide-react';
import {
  buildVidSrcEmbedUrl,
  buildTwoEmbedUrl,
  buildYoutubeTrailerEmbedUrl,
  fetchTmdbItemFullDetails,
  fetchTmdbTvSeasonEpisodes,
  type TmdbMediaItem,
  type TmdbEpisode,
} from '../data/catalog';

export type PlayerServerTab = 'trailer' | 'vidsrc' | '2embed';

interface StreamPlayerModalProps {
  item: TmdbMediaItem | null;
  initialServerTab?: PlayerServerTab;
  initialSeason?: number;
  initialEpisode?: number;
  isInWatchlist: boolean;
  isLiked: boolean;
  onToggleWatchlist: (item: TmdbMediaItem) => void;
  onToggleLike: (item: TmdbMediaItem) => void;
  onClose: () => void;
}

export const StreamPlayerModal: React.FC<StreamPlayerModalProps> = ({
  item,
  initialServerTab = 'vidsrc',
  initialSeason = 1,
  initialEpisode = 1,
  isInWatchlist,
  isLiked,
  onToggleWatchlist,
  onToggleLike,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<PlayerServerTab>(initialServerTab);
  const [tmdbIdInput, setTmdbIdInput] = useState<string>(
    item ? String(item.tmdbId) : ''
  );
  const [imdbIdInput, setImdbIdInput] = useState<string>(item?.imdbId || '');
  const [trailerKey, setTrailerKey] = useState<string | null>(
    item?.youtubeTrailerKey || null
  );
  const [season, setSeason] = useState<number>(initialSeason);
  const [episode, setEpisode] = useState<number>(initialEpisode);
  const [episodes, setEpisodes] = useState<TmdbEpisode[]>([]);
  const [numberOfSeasons, setNumberOfSeasons] = useState<number>(
    item?.numberOfSeasons || 1
  );
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);

  // Fetch live TMDB v3 details (`/movie/{id}?append_to_response=external_ids,videos,similar` or `/tv/{id}?append_to_response=external_ids,videos,similar`)
  useEffect(() => {
    if (!item) return;
    let mounted = true;
    setActiveTab(initialServerTab);
    setTmdbIdInput(String(item.tmdbId));
    setImdbIdInput(item.imdbId || '');
    setTrailerKey(item.youtubeTrailerKey || null);
    setSeason(initialSeason);
    setEpisode(initialEpisode);
    setNumberOfSeasons(item.numberOfSeasons || 1);
    setLoadingDetails(true);

    fetchTmdbItemFullDetails(item)
      .then((enriched) => {
        if (!mounted) return;
        setTmdbIdInput(String(enriched.tmdbId));
        setImdbIdInput(enriched.imdbId || '');
        setTrailerKey(enriched.youtubeTrailerKey || null);
        if (enriched.numberOfSeasons) {
          setNumberOfSeasons(enriched.numberOfSeasons);
        }
      })
      .catch(() => {
        // Keep item defaults if detail request fails
      })
      .finally(() => {
        if (mounted) setLoadingDetails(false);
      });

    return () => {
      mounted = false;
    };
  }, [item, initialServerTab, initialSeason, initialEpisode]);

  // Fetch live TV season episodes (`/tv/{id}/season/{seasonNumber}`) when viewing a TV series
  useEffect(() => {
    if (!item || item.mediaType !== 'tv') {
      setEpisodes([]);
      return;
    }
    let mounted = true;
    fetchTmdbTvSeasonEpisodes(item.tmdbId, season)
      .then((eps) => {
        if (!mounted) return;
        setEpisodes(eps);
      })
      .catch(() => {
        if (mounted) setEpisodes([]);
      });
    return () => {
      mounted = false;
    };
  }, [item?.tmdbId, item?.mediaType, season]);

  if (!item) return null;

  const effectiveTmdbId = tmdbIdInput.trim() || String(item.tmdbId);
  const effectiveImdbId = imdbIdInput.trim() || item.imdbId || effectiveTmdbId;

  const vidSrcUrl = buildVidSrcEmbedUrl(
    item.mediaType,
    effectiveTmdbId,
    season,
    episode
  );
  const twoEmbedUrl = buildTwoEmbedUrl(
    item.mediaType,
    effectiveImdbId,
    season,
    episode
  );
  const trailerUrl = trailerKey ? buildYoutubeTrailerEmbedUrl(trailerKey) : null;

  const activeIframeUrl =
    activeTab === 'trailer' && trailerUrl
      ? trailerUrl
      : activeTab === '2embed'
        ? twoEmbedUrl
        : vidSrcUrl;

  const seasonCount = Math.max(1, numberOfSeasons || 1);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/95 backdrop-blur-md flex justify-center p-2 sm:p-5">
      <div className="relative w-full max-w-6xl bg-[#121212] border border-neutral-800 rounded-md overflow-hidden shadow-2xl my-auto">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 bg-[#181818] border-b border-neutral-800">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[#E50914] font-display text-2xl tracking-wider shrink-0">
              NETSTREAM PLAYER
            </span>
            <span className="text-neutral-600" aria-hidden="true">
              ·
            </span>
            <h2 className="text-base md:text-lg font-semibold text-white truncate">
              {item.title}
            </h2>
            <span className="hidden md:inline text-xs text-neutral-400 font-mono-code shrink-0">
              {item.mediaType === 'tv'
                ? `S${season}:E${episode} · TMDB ${effectiveTmdbId} · IMDB ${
                    imdbIdInput || (loadingDetails ? 'Loading...' : 'N/A')
                  }`
                : `${item.releaseYear} · TMDB ${effectiveTmdbId} · IMDB ${
                    imdbIdInput || (loadingDetails ? 'Loading...' : 'N/A')
                  }`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWatchlist(item)}
              className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isInWatchlist ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#E50914]" />
                  <span>In My List</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>+ My List</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleLike(item)}
              className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isLiked
                  ? 'bg-[#E50914]/20 border border-[#E50914] text-white'
                  : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
              }`}
            >
              <ThumbsUp
                className={`w-3.5 h-3.5 ${isLiked ? 'text-[#E50914] fill-current' : ''}`}
              />
              <span>{isLiked ? 'Liked' : 'Like'}</span>
            </button>

            <a
              href={activeIframeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded bg-[#E50914] hover:bg-[#f6121d] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open in New Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close player"
              className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean Server & Official Trailer Switcher Bar */}
        <div className="px-5 py-3 bg-[#161616] border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('trailer')}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'trailer'
                  ? 'bg-[#E50914] text-white'
                  : 'bg-[#222222] hover:bg-neutral-800 text-neutral-300 border border-neutral-700'
              }`}
            >
              <Youtube className="w-4 h-4" />
              <span>
                Official Trailer {trailerKey ? `(${trailerKey})` : '(TMDB Videos)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('vidsrc')}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'vidsrc'
                  ? 'bg-[#E50914] text-white'
                  : 'bg-[#222222] hover:bg-neutral-800 text-neutral-300 border border-neutral-700'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>Server 1 (VidSrc · TMDB {effectiveTmdbId})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('2embed')}
              className={`px-3.5 py-2 rounded text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === '2embed'
                  ? 'bg-[#E50914] text-white'
                  : 'bg-[#222222] hover:bg-neutral-800 text-neutral-300 border border-neutral-700'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>Server 2 (2Embed · IMDB {effectiveImdbId})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-neutral-400 min-w-0">
            <span className="shrink-0">Active URL:</span>
            <code className="px-2.5 py-1 rounded bg-black/80 border border-neutral-800 text-emerald-400 font-mono-code truncate max-w-xs sm:max-w-md">
              {activeIframeUrl}
            </code>
          </div>
        </div>

        {/* Responsive 16:9 Stream Iframe with ad-blocking sandbox="allow-scripts allow-same-origin allow-forms allow-presentation" */}
        <div className="relative w-full aspect-video bg-black border-b border-neutral-800">
          {activeTab === 'trailer' && !trailerUrl ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
              <p className="text-sm text-neutral-300">
                {loadingDetails
                  ? 'Fetching official YouTube trailer key from TMDB API v3 (/videos)...'
                  : 'No YouTube trailer video key was returned by TMDB for this title.'}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('vidsrc')}
                className="px-4 py-2 rounded bg-[#E50914] text-white text-xs font-semibold cursor-pointer"
              >
                Switch to Server 1 (VidSrc)
              </button>
            </div>
          ) : (
            <iframe
              key={activeIframeUrl}
              src={activeIframeUrl}
              title={`${item.title} - ${activeTab}`}
              width="100%"
              height="100%"
              frameBorder="0"
              allowFullScreen
              sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
              referrerPolicy="no-referrer"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              className="w-full h-full border-0"
            />
          )}
        </div>

        {/* ID / Season / Episode Controls & TV Episode List */}
        <div className="p-5 bg-[#141414] space-y-5">
          <div className="p-4 rounded bg-[#1b1b1b] border border-neutral-800 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white mr-2">
                <Sliders className="w-4 h-4 text-[#E50914]" />
                <span>Stream Parameters:</span>
              </div>

              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">
                  TMDB ID (VidSrc)
                </label>
                <input
                  type="text"
                  value={tmdbIdInput}
                  onChange={(e) => setTmdbIdInput(e.target.value)}
                  className="w-28 px-2.5 py-1.5 rounded bg-[#111111] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">
                  IMDB ID (2Embed)
                </label>
                <input
                  type="text"
                  value={imdbIdInput}
                  onChange={(e) => setImdbIdInput(e.target.value)}
                  placeholder="tt..."
                  className="w-32 px-2.5 py-1.5 rounded bg-[#111111] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                />
              </div>

              {item.mediaType === 'tv' && (
                <>
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Season (s)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={season}
                      onChange={(e) =>
                        setSeason(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-20 px-2.5 py-1.5 rounded bg-[#111111] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Episode (e)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={episode}
                      onChange={(e) =>
                        setEpisode(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-20 px-2.5 py-1.5 rounded bg-[#111111] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="text-xs text-neutral-400 font-mono-code">
              <span>VidSrc: </span>
              <span className="text-neutral-200">
                {item.mediaType === 'tv'
                  ? `/embed/tv/${effectiveTmdbId}/${season}/${episode}`
                  : `/embed/movie/${effectiveTmdbId}`}
              </span>
              <span className="mx-2">·</span>
              <span>2Embed: </span>
              <span className="text-neutral-200">
                {item.mediaType === 'tv'
                  ? `/embedtv/${effectiveImdbId}&s=${season}&e=${episode}`
                  : `/embed/${effectiveImdbId}`}
              </span>
            </div>
          </div>

          {/* Interactive TV Season & Episode Picker inside Player Modal */}
          {item.mediaType === 'tv' && (
            <div className="p-4 rounded bg-[#1b1b1b] border border-neutral-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Tv className="w-4 h-4 text-[#E50914]" />
                  <h3 className="text-sm font-semibold text-white">
                    Season &amp; Episode Selector · {item.title}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {Array.from({ length: Math.min(10, seasonCount) }, (_, i) => i + 1).map(
                    (sNum) => (
                      <button
                        key={sNum}
                        type="button"
                        onClick={() => {
                          setSeason(sNum);
                          setEpisode(1);
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                          season === sNum
                            ? 'bg-[#E50914] text-white'
                            : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-700'
                        }`}
                      >
                        Season {sNum}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {episodes.map((ep) => {
                  const isActiveEp = episode === ep.episode_number;
                  return (
                    <button
                      key={ep.id || ep.episode_number}
                      type="button"
                      onClick={() => {
                        setEpisode(ep.episode_number);
                        if (activeTab === 'trailer') {
                          setActiveTab('vidsrc');
                        }
                      }}
                      className={`p-3 rounded text-left border transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                        isActiveEp
                          ? 'bg-[#E50914]/20 border-[#E50914] text-white'
                          : 'bg-[#121212] hover:bg-neutral-800/80 border-neutral-800 text-neutral-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          S{season}:E{ep.episode_number} · {ep.name}
                        </p>
                        <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                          {ep.overview}
                        </p>
                      </div>
                      <Play className="w-3.5 h-3.5 text-[#E50914] shrink-0 mt-0.5 fill-current" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

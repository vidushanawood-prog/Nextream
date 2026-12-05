import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ExternalLink,
  Server,
  Sliders,
  Info,
  Copy,
  Check,
  Film,
  Tv,
  RotateCcw,
  Bookmark,
  BookmarkCheck,
} from 'lucide-react';
import {
  STREAM_ENDPOINTS,
  type CatalogItem,
  type StreamEndpointSpec,
} from '../data/catalog';

interface StreamPlayerModalProps {
  item: CatalogItem | null;
  initialEndpointId?: string;
  isInWatchlist: boolean;
  onToggleWatchlist: (item: CatalogItem) => void;
  onClose: () => void;
}

export const StreamPlayerModal: React.FC<StreamPlayerModalProps> = ({
  item,
  initialEndpointId,
  isInWatchlist,
  onToggleWatchlist,
  onClose,
}) => {
  // Determine appropriate default endpoint based on movie vs series
  const defaultEndpointIdForItem = useMemo(() => {
    if (initialEndpointId) return initialEndpointId;
    if (!item) return 'multiembed-direct-movie-imdb';
    return item.mediaType === 'series'
      ? 'multiembed-direct-episode-imdb'
      : 'multiembed-direct-movie-imdb';
  }, [item, initialEndpointId]);

  const [selectedEndpointId, setSelectedEndpointId] = useState<string>(defaultEndpointIdForItem);
  const [seHost, setSeHost] = useState<string>('yourwebsite.com');
  const [imdbId, setImdbId] = useState<string>(item?.imdbId || 'tt8385148');
  const [tmdbId, setTmdbId] = useState<string>(item?.tmdbId || '522931');
  const [season, setSeason] = useState<number>(item?.defaultSeason || 1);
  const [episode, setEpisode] = useState<number>(item?.defaultEpisode || 1);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  useEffect(() => {
    if (!item) return;
    setImdbId(item.imdbId);
    setTmdbId(item.tmdbId);
    setSeason(item.defaultSeason || 1);
    setEpisode(item.defaultEpisode || 1);
    if (initialEndpointId) {
      setSelectedEndpointId(initialEndpointId);
    } else {
      setSelectedEndpointId(
        item.mediaType === 'series'
          ? 'multiembed-direct-episode-imdb'
          : 'multiembed-direct-movie-imdb'
      );
    }
  }, [item, initialEndpointId]);

  if (!item) return null;

  const activeEndpoint: StreamEndpointSpec =
    STREAM_ENDPOINTS.find((ep) => ep.id === selectedEndpointId) || STREAM_ENDPOINTS[0];

  const cleanHost = seHost.replace(/^https?:\/\//, '').replace(/\/+$/, '') || 'yourwebsite.com';

  const activeStreamUrl = activeEndpoint.buildUrl({
    seHost: cleanHost,
    imdbId: imdbId.trim(),
    tmdbId: tmdbId.trim(),
    season: Number(season) || 1,
    episode: Number(episode) || 1,
  });

  const handleLoadEndpointFallbackSample = (endpoint: StreamEndpointSpec) => {
    setSelectedEndpointId(endpoint.id);
    if (endpoint.sampleImdbId) setImdbId(endpoint.sampleImdbId);
    if (endpoint.sampleTmdbId) setTmdbId(endpoint.sampleTmdbId);
    if (endpoint.sampleSeason) setSeason(endpoint.sampleSeason);
    if (endpoint.sampleEpisode) setEpisode(endpoint.sampleEpisode);
  };

  const handleResetToSelectedItem = () => {
    setImdbId(item.imdbId);
    setTmdbId(item.tmdbId);
    setSeason(item.defaultSeason || 1);
    setEpisode(item.defaultEpisode || 1);
  };

  const handleCopyStreamUrl = async () => {
    try {
      await navigator.clipboard.writeText(activeStreamUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const activeSeasonObj = item.seasons?.find((s) => s.seasonNumber === season) || item.seasons?.[0];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/90 backdrop-blur-md flex justify-center p-3 md:p-6">
      <div className="relative w-full max-w-6xl bg-[#141414] border border-neutral-800 rounded-md overflow-hidden shadow-2xl my-auto">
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
            <span className="hidden sm:inline text-xs text-neutral-400 font-mono-code shrink-0">
              {item.mediaType === 'series'
                ? `S${season}:E${episode} · IMDB ${imdbId} · TMDB ${tmdbId}`
                : `${item.year} · IMDB ${imdbId} · TMDB ${tmdbId}`}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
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
                  <span>Add to My List</span>
                </>
              )}
            </button>

            <a
              href={activeStreamUrl}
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

        {/* Responsive 16:9 Stream Iframe Container (no sandbox attribute, allowFullScreen, referrerPolicy="no-referrer") */}
        <div className="relative w-full aspect-video bg-black border-b border-neutral-800">
          <iframe
            key={activeStreamUrl}
            src={activeStreamUrl}
            title={`${item.title} - ${activeEndpoint.label}`}
            className="w-full h-full border-0"
            allowFullScreen
            referrerPolicy="no-referrer"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          />
        </div>

        {/* Active Stream URL Readout & Third-Party Notice */}
        <div className="px-5 py-3 bg-[#181818] border-b border-neutral-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-xs font-medium text-neutral-400 shrink-0">Active Endpoint URL:</span>
            <code className="px-2.5 py-1 rounded bg-black/70 border border-neutral-800 text-xs text-emerald-400 font-mono-code truncate flex-1">
              {activeStreamUrl}
            </code>
            <button
              type="button"
              onClick={handleCopyStreamUrl}
              className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy URL</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <Info className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
            <span>
              Note: Third-party stream hosts may display ads/redirects. Replace{' '}
              <code className="text-neutral-200 font-mono-code">yourwebsite.com</code> with your SE
              Player host when ready.
            </span>
          </div>
        </div>

        {/* Controls Grid: Left = 12 Endpoint Switcher, Right = Manual ID/Season/Episode Override & Series Episode Picker */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#141414]">
          {/* All 12 Requested Player Endpoints Switcher */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-[#E50914]" />
                <h3 className="text-sm font-semibold text-white">
                  Server &amp; Endpoint Switcher (All 12 Requested Formats)
                </h3>
              </div>
              <span className="text-xs text-neutral-400">
                Click any server to switch stream or load its sample ID
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STREAM_ENDPOINTS.map((ep) => {
                const isSelected = ep.id === activeEndpoint.id;
                return (
                  <div
                    key={ep.id}
                    className={`p-3 rounded border transition-colors flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#E50914]/15 border-[#E50914] text-white'
                        : 'bg-[#1b1b1b] border-neutral-800 hover:border-neutral-700 text-neutral-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEndpointId(ep.id)}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          {ep.targetType === 'movie' ? (
                            <Film className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
                          ) : (
                            <Tv className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
                          )}
                          <span className="truncate">{ep.label}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-neutral-400 font-mono-code break-all">
                          {ep.templateDisplay}
                        </p>
                      </button>
                    </div>

                    <div className="pt-1.5 border-t border-neutral-800/80 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-neutral-400 font-mono-code truncate">
                        Sample: {ep.sampleFallbackQuery}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadEndpointFallbackSample(ep)}
                          className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Load Sample
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedEndpointId(ep.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                            isSelected
                              ? 'bg-[#E50914] text-white'
                              : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          {isSelected ? 'Active' : 'Use'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Manual ID / Season / Episode Override Bar + Series Episode Selector */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-4 rounded bg-[#1b1b1b] border border-neutral-800 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#E50914]" />
                  <h3 className="text-sm font-semibold text-white">
                    Manual ID / Season / Episode Override
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleResetToSelectedItem}
                  className="text-xs text-neutral-400 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Title</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    IMDB ID (<code className="font-mono-code">video_id</code>)
                  </label>
                  <input
                    type="text"
                    value={imdbId}
                    onChange={(e) => setImdbId(e.target.value)}
                    placeholder="tt8385148"
                    className="w-full px-3 py-1.5 rounded bg-[#121212] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    TMDB ID (<code className="font-mono-code">tmdb=1</code>)
                  </label>
                  <input
                    type="text"
                    value={tmdbId}
                    onChange={(e) => setTmdbId(e.target.value)}
                    placeholder="522931"
                    className="w-full px-3 py-1.5 rounded bg-[#121212] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Season (<code className="font-mono-code">s</code>)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={season}
                    onChange={(e) => setSeason(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-1.5 rounded bg-[#121212] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    Episode (<code className="font-mono-code">e</code>)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={episode}
                    onChange={(e) => setEpisode(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-1.5 rounded bg-[#121212] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">
                    SE Player Host
                  </label>
                  <input
                    type="text"
                    value={seHost}
                    onChange={(e) => setSeHost(e.target.value)}
                    placeholder="yourwebsite.com"
                    className="w-full px-3 py-1.5 rounded bg-[#121212] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
                  />
                </div>
              </div>

              {/* Quick sample preset buttons matching exact prompt IDs */}
              <div className="pt-2 border-t border-neutral-800">
                <p className="text-[11px] text-neutral-400 mb-2">
                  Quick Test Presets (Requested Prompt Sample Fallbacks):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setImdbId('tt8385148');
                      setTmdbId('522931');
                      setSelectedEndpointId('multiembed-std-movie-imdb');
                    }}
                    className="px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] font-mono-code text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Movie: tt8385148 / 522931
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImdbId('tt6791350');
                      setTmdbId('447365');
                      setSelectedEndpointId('multiembed-direct-movie-imdb');
                    }}
                    className="px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] font-mono-code text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Movie: tt6791350 / 447365
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImdbId('tt2861424');
                      setTmdbId('60625');
                      setSeason(5);
                      setEpisode(5);
                      setSelectedEndpointId('se-episode-imdb');
                    }}
                    className="px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] font-mono-code text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    TV: tt2861424 / 60625 (S5:E5)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImdbId('tt13157618');
                      setTmdbId('114472');
                      setSeason(1);
                      setEpisode(2);
                      setSelectedEndpointId('multiembed-direct-episode-imdb');
                    }}
                    className="px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] font-mono-code text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    TV: tt13157618 / 114472 (S1:E2)
                  </button>
                </div>
              </div>
            </div>

            {/* Season & Episode Picker for TV Series */}
            {item.seasons && item.seasons.length > 0 && (
              <div className="p-4 rounded bg-[#1b1b1b] border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-white">
                    Series Episodes · {item.title}
                  </h4>
                  <div className="flex items-center gap-1.5">
                    {item.seasons.map((s) => (
                      <button
                        key={s.seasonNumber}
                        type="button"
                        onClick={() => {
                          setSeason(s.seasonNumber);
                          setEpisode(s.episodes[0]?.episodeNumber || 1);
                          if (activeEndpoint.targetType === 'movie') {
                            setSelectedEndpointId('multiembed-direct-episode-imdb');
                          }
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                          season === s.seasonNumber
                            ? 'bg-[#E50914] text-white'
                            : 'bg-neutral-900 text-neutral-400 hover:text-white'
                        }`}
                      >
                        Season {s.seasonNumber}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {activeSeasonObj?.episodes.map((epItem) => {
                    const isCurrentEp =
                      season === activeSeasonObj.seasonNumber &&
                      episode === epItem.episodeNumber;
                    return (
                      <button
                        key={epItem.episodeNumber}
                        type="button"
                        onClick={() => {
                          setSeason(activeSeasonObj.seasonNumber);
                          setEpisode(epItem.episodeNumber);
                          if (activeEndpoint.targetType === 'movie') {
                            setSelectedEndpointId('multiembed-direct-episode-imdb');
                          }
                        }}
                        className={`w-full p-2.5 rounded text-left transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                          isCurrentEp
                            ? 'bg-[#E50914]/20 border border-[#E50914]'
                            : 'bg-[#121212] hover:bg-neutral-800/80 border border-neutral-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white">
                            E{epItem.episodeNumber} · {epItem.title}
                          </p>
                          <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                            {epItem.synopsis}
                          </p>
                        </div>
                        <span className="text-[11px] text-neutral-400 font-mono-code shrink-0">
                          {epItem.duration}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Title Synopsis */}
            <div className="p-4 rounded bg-[#1b1b1b] border border-neutral-800 space-y-2">
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <span>{item.year}</span>
                <span aria-hidden="true">·</span>
                <span>{item.maturity}</span>
                <span aria-hidden="true">·</span>
                <span>{item.duration}</span>
                <span aria-hidden="true">·</span>
                <span>IMDb {item.rating.toFixed(1)}</span>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">{item.overview}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

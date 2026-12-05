import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Plus,
  Check,
  ThumbsUp,
  Film,
  Tv,
  Youtube,
  Clock,
} from 'lucide-react';
import {
  fetchTmdbItemFullDetails,
  fetchTmdbTvSeasonEpisodes,
  getTmdbPosterUrl,
  type TmdbMediaItem,
  type TmdbEpisode,
} from '../data/catalog';
import { ResilientPoster } from './ResilientPoster';

interface MoreInfoModalProps {
  item: TmdbMediaItem | null;
  allItems: TmdbMediaItem[];
  isInWatchlist: boolean;
  isLiked: boolean;
  onPlay: (
    item: TmdbMediaItem,
    initialMode?: 'trailer' | 'vidsrc' | '2embed',
    season?: number,
    episode?: number
  ) => void;
  onToggleWatchlist: (item: TmdbMediaItem) => void;
  onToggleLike: (item: TmdbMediaItem) => void;
  onSelectRelated: (item: TmdbMediaItem) => void;
  onClose: () => void;
}

export const MoreInfoModal: React.FC<MoreInfoModalProps> = ({
  item,
  allItems,
  isInWatchlist,
  isLiked,
  onPlay,
  onToggleWatchlist,
  onToggleLike,
  onSelectRelated,
  onClose,
}) => {
  const [detailedItem, setDetailedItem] = useState<TmdbMediaItem | null>(item);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [episodes, setEpisodes] = useState<TmdbEpisode[]>([]);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);
  const [loadingEpisodes, setLoadingEpisodes] = useState<boolean>(false);

  // Fetch live TMDB `/movie/{id}?append_to_response=external_ids,videos,similar` or `/tv/{id}?append_to_response=external_ids,videos,similar`
  useEffect(() => {
    if (!item) {
      setDetailedItem(null);
      return;
    }
    let mounted = true;
    setDetailedItem(item);
    setSelectedSeason(1);
    setLoadingDetails(true);

    fetchTmdbItemFullDetails(item)
      .then((enriched) => {
        if (!mounted) return;
        setDetailedItem(enriched);
      })
      .catch(() => {
        // Keep initial item metadata if detail call errors
      })
      .finally(() => {
        if (mounted) setLoadingDetails(false);
      });

    return () => {
      mounted = false;
    };
  }, [item]);

  // Fetch live `/tv/{id}/season/{seasonNumber}` when inspecting a TV series
  useEffect(() => {
    if (!detailedItem || detailedItem.mediaType !== 'tv') {
      setEpisodes([]);
      return;
    }
    let mounted = true;
    setLoadingEpisodes(true);
    fetchTmdbTvSeasonEpisodes(detailedItem.tmdbId, selectedSeason)
      .then((eps) => {
        if (!mounted) return;
        setEpisodes(eps);
      })
      .catch(() => {
        if (mounted) setEpisodes([]);
      })
      .finally(() => {
        if (mounted) setLoadingEpisodes(false);
      });

    return () => {
      mounted = false;
    };
  }, [detailedItem?.tmdbId, detailedItem?.mediaType, selectedSeason]);

  if (!detailedItem) return null;

  const relatedItems =
    detailedItem.similarItems && detailedItem.similarItems.length > 0
      ? detailedItem.similarItems
      : allItems
          .filter(
            (m) =>
              m.id !== detailedItem.id &&
              m.genres.some((g) => detailedItem.genres.includes(g))
          )
          .slice(0, 6);

  const seasonCount = Math.max(
    1,
    detailedItem.numberOfSeasons || detailedItem.seasons?.length || 1
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex justify-center p-4 md:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#181818] border border-neutral-800 rounded-md overflow-hidden shadow-2xl my-auto"
      >
        {/* Hero Backdrop Header */}
        <div className="relative h-72 sm:h-96 w-full overflow-hidden bg-neutral-900">
          <ResilientPoster
            src={detailedItem.backdropUrl || detailedItem.posterUrl}
            alt={detailedItem.title}
            title={detailedItem.title}
            subtitle={`TMDB ${detailedItem.tmdbId}`}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#181818]/90 via-transparent to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail modal"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#181818]/90 hover:bg-neutral-800 flex items-center justify-center text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-6 left-6 right-6">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#E50914] mb-1">
              TMDB API V3 LIVE ·{' '}
              {detailedItem.mediaType === 'tv' ? 'TV SERIES' : 'FEATURE FILM'}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-white tracking-wide">
              {detailedItem.title}
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlay(detailedItem, 'vidsrc', selectedSeason, 1)}
                className="px-6 py-2.5 rounded bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Stream (VidSrc / 2Embed)</span>
              </button>

              <button
                type="button"
                onClick={() => onPlay(detailedItem, 'trailer', selectedSeason, 1)}
                className="px-4 py-2.5 rounded bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Youtube className="w-4 h-4" />
                <span>Official Trailer</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(detailedItem)}
                className="px-4 py-2.5 rounded bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isInWatchlist ? (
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

              <button
                type="button"
                onClick={() => onToggleLike(detailedItem)}
                className={`px-3.5 py-2.5 rounded border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isLiked
                    ? 'bg-[#E50914]/20 border-[#E50914] text-white'
                    : 'bg-neutral-900/90 hover:bg-neutral-800 border-neutral-700 text-neutral-300'
                }`}
              >
                <ThumbsUp
                  className={`w-4 h-4 ${isLiked ? 'text-[#E50914] fill-current' : ''}`}
                />
                <span>{isLiked ? 'Liked' : 'Rate'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Movie / TV Details & External IDs Split */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300 font-mono-code">
              <span className="text-emerald-400 font-semibold">
                {detailedItem.matchScore}% Match
              </span>
              <span aria-hidden="true">·</span>
              <span>{detailedItem.releaseYear}</span>
              <span aria-hidden="true">·</span>
              <span>{detailedItem.maturityRating}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-white">
                <Clock className="w-3.5 h-3.5 text-[#E50914]" />
                {detailedItem.runtimeDisplay}
              </span>
              <span aria-hidden="true">·</span>
              <span>★ {detailedItem.voteAverage.toFixed(1)} TMDB</span>
            </div>

            <p className="text-sm sm:text-base text-neutral-200 leading-relaxed">
              {detailedItem.overview || 'Overview loaded from TMDB API v3.'}
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-xs text-neutral-400">
            <p>
              <span className="text-neutral-500">Media Type: </span>
              <span className="text-neutral-200 uppercase font-mono-code">
                {detailedItem.mediaType}
              </span>
            </p>
            <p>
              <span className="text-neutral-500">TMDB ID: </span>
              <span className="text-emerald-400 font-mono-code">{detailedItem.tmdbId}</span>
            </p>
            <p>
              <span className="text-neutral-500">IMDB ID (external_ids): </span>
              <span className="text-emerald-400 font-mono-code">
                {loadingDetails
                  ? 'Loading...'
                  : detailedItem.imdbId || `tmdb:${detailedItem.tmdbId}`}
              </span>
            </p>
            <p>
              <span className="text-neutral-500">Genres: </span>
              <span className="text-neutral-200">
                {detailedItem.genres.length > 0
                  ? detailedItem.genres.join(' · ')
                  : 'TMDB Catalog'}
              </span>
            </p>
            {detailedItem.youtubeTrailerKey && (
              <p>
                <span className="text-neutral-500">YouTube Trailer Key: </span>
                <span className="text-neutral-200 font-mono-code">
                  {detailedItem.youtubeTrailerKey}
                </span>
              </p>
            )}
          </div>
        </div>

        {/* TV Series Season & Episode List (fetched live via /tv/{id}/season/{seasonNumber}) */}
        {detailedItem.mediaType === 'tv' && (
          <div className="px-6 sm:px-8 pb-6 pt-4 border-t border-neutral-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-[#E50914]" />
                <h3 className="font-display text-2xl tracking-wide text-white">
                  Episodes · Season {selectedSeason}
                </h3>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {Array.from({ length: Math.min(10, seasonCount) }, (_, i) => i + 1).map(
                  (sNum) => (
                    <button
                      key={sNum}
                      type="button"
                      onClick={() => setSelectedSeason(sNum)}
                      className={`px-3 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                        selectedSeason === sNum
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

            {loadingEpisodes ? (
              <div className="py-8 text-center text-xs text-neutral-400 font-mono-code">
                Fetching /tv/{detailedItem.tmdbId}/season/{selectedSeason} from TMDB v3...
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {episodes.map((ep) => (
                  <div
                    key={ep.id || ep.episode_number}
                    onClick={() =>
                      onPlay(
                        detailedItem,
                        'vidsrc',
                        selectedSeason,
                        ep.episode_number
                      )
                    }
                    className="group p-3.5 rounded bg-[#202020] hover:bg-[#282828] border border-neutral-800 hover:border-[#E50914] flex items-center justify-between gap-4 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="font-display text-2xl text-neutral-500 group-hover:text-[#E50914] w-7 shrink-0">
                        {String(ep.episode_number).padStart(2, '0')}
                      </span>
                      {ep.still_path && (
                        <img
                          src={getTmdbPosterUrl(ep.still_path)}
                          alt={ep.name}
                          referrerPolicy="no-referrer"
                          className="hidden sm:block w-24 h-14 object-cover rounded bg-neutral-900 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {ep.name}
                        </p>
                        <p className="text-xs text-neutral-400 line-clamp-2 mt-0.5">
                          {ep.overview}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {ep.runtime && (
                        <span className="text-xs text-neutral-400 font-mono-code">
                          {ep.runtime}m
                        </span>
                      )}
                      <div className="px-3 py-1.5 rounded bg-[#E50914] text-white text-xs font-semibold flex items-center gap-1">
                        <Play className="w-3 h-3 fill-current" />
                        <span>Play S{selectedSeason}:E{ep.episode_number}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* More Like This Recommendations Grid (from TMDB append_to_response=similar) */}
        {relatedItems.length > 0 && (
          <div className="px-6 sm:px-8 pb-8 pt-4 border-t border-neutral-800">
            <h3 className="font-display text-2xl tracking-wide text-white mb-4 flex items-center gap-2">
              <Film className="w-4 h-4 text-[#E50914]" />
              <span>More Like This</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {relatedItems.map((rel) => (
                <div
                  key={rel.id}
                  onClick={() => onSelectRelated(rel)}
                  className="group rounded bg-[#222222] border border-neutral-800 hover:border-neutral-600 overflow-hidden flex flex-col cursor-pointer transition-colors"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-900">
                    <ResilientPoster
                      src={rel.backdropUrl || rel.posterUrl}
                      alt={rel.title}
                      title={rel.title}
                      subtitle={`TMDB ${rel.tmdbId}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-neutral-200 font-mono-code">
                      <span className="text-emerald-400 font-semibold">
                        {rel.matchScore}% Match
                      </span>
                      <span>{rel.releaseYear}</span>
                    </div>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold text-white truncate">
                        {rel.title}
                      </h4>
                      <p className="text-[11px] text-neutral-400 line-clamp-2 mt-1">
                        {rel.overview}
                      </p>
                    </div>
                    <div className="text-[11px] text-neutral-500 font-mono-code">
                      TMDB {rel.tmdbId} · {rel.genres.slice(0, 2).join(' · ')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

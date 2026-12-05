import React from 'react';
import {
  X,
  Play,
  Plus,
  Check,
  ThumbsUp,
  ExternalLink,
  Clock,
  Film,
  Sparkles,
} from 'lucide-react';
import {
  buildArchiveDetailsUrl,
  type ArchiveMovie,
} from '../data/catalog';
import { ResilientPoster } from './ResilientPoster';

interface MoreInfoModalProps {
  movie: ArchiveMovie | null;
  allMovies: ArchiveMovie[];
  isInWatchlist: boolean;
  isLiked: boolean;
  onPlay: (movie: ArchiveMovie) => void;
  onToggleWatchlist: (movie: ArchiveMovie) => void;
  onToggleLike: (movie: ArchiveMovie) => void;
  onSelectRelated: (movie: ArchiveMovie) => void;
  onClose: () => void;
}

export const MoreInfoModal: React.FC<MoreInfoModalProps> = ({
  movie,
  allMovies,
  isInWatchlist,
  isLiked,
  onPlay,
  onToggleWatchlist,
  onToggleLike,
  onSelectRelated,
  onClose,
}) => {
  if (!movie) return null;

  const relatedMovies = allMovies
    .filter(
      (m) =>
        m.id !== movie.id &&
        m.genres.some((g) => movie.genres.includes(g))
    )
    .slice(0, 6);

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
          <img
            src={movie.backdropUrl || movie.posterUrl}
            alt={movie.title}
            referrerPolicy="no-referrer"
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
              INTERNET ARCHIVE FEATURE FILM · {movie.runtimeDisplay}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-white tracking-wide">
              {movie.title}
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlay(movie)}
                className="px-6 py-2.5 rounded bg-white hover:bg-neutral-200 text-black text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Feature ({movie.runtimeDisplay})</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(movie)}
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
                    <span>My List</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleLike(movie)}
                aria-label="Rate this movie"
                className={`px-3.5 py-2.5 rounded border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isLiked
                    ? 'bg-[#E50914]/20 border-[#E50914] text-white'
                    : 'bg-neutral-900/90 hover:bg-neutral-800 border-neutral-700 text-neutral-300'
                }`}
              >
                <ThumbsUp className={`w-4 h-4 ${isLiked ? 'text-[#E50914] fill-current' : ''}`} />
                <span>{isLiked ? 'Rated Top Pick' : 'Rate'}</span>
              </button>

              <a
                href={buildArchiveDetailsUrl(movie.identifier)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2.5 rounded bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700 text-xs font-medium text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Archive.org Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Movie Details & Metadata Split */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300 font-mono-code">
              <span className="text-emerald-400 font-semibold">{movie.matchScore}% Match</span>
              <span aria-hidden="true">·</span>
              <span>{movie.year}</span>
              <span aria-hidden="true">·</span>
              <span>{movie.rating}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-white">
                <Clock className="w-3.5 h-3.5 text-[#E50914]" />
                {movie.runtimeDisplay} ({movie.runtimeMinutes} mins)
              </span>
              <span aria-hidden="true">·</span>
              <span>HD Direct Embed</span>
            </div>

            <p className="text-sm sm:text-base text-neutral-200 leading-relaxed">
              {movie.overview}
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-xs text-neutral-400">
            <p>
              <span className="text-neutral-500">Director: </span>
              <span className="text-neutral-200">{movie.director}</span>
            </p>
            <p>
              <span className="text-neutral-500">Cast: </span>
              <span className="text-neutral-200">{movie.cast.join(', ')}</span>
            </p>
            <p>
              <span className="text-neutral-500">Genres: </span>
              <span className="text-neutral-200">{movie.genres.join(' · ')}</span>
            </p>
            <p>
              <span className="text-neutral-500">Archive ID: </span>
              <span className="text-neutral-200 font-mono-code">{movie.identifier}</span>
            </p>
            <p>
              <span className="text-neutral-500">Collection: </span>
              <span className="text-neutral-200 font-mono-code">{movie.collection}</span>
            </p>
          </div>
        </div>

        {/* More Like This Grid */}
        {relatedMovies.length > 0 && (
          <div className="px-6 sm:px-8 pb-8 pt-4 border-t border-neutral-800">
            <h3 className="font-display text-2xl tracking-wide text-white mb-4">
              More Like This (Full-Length Feature Films)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {relatedMovies.map((rel) => (
                <div
                  key={rel.id}
                  onClick={() => onSelectRelated(rel)}
                  className="group rounded bg-[#222222] border border-neutral-800 hover:border-neutral-600 overflow-hidden flex flex-col cursor-pointer transition-colors"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-900">
                    <ResilientPoster
                      src={rel.posterUrl}
                      alt={rel.title}
                      title={rel.title}
                      subtitle={rel.runtimeDisplay}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-neutral-200 font-mono-code">
                      <span className="text-emerald-400 font-semibold">{rel.matchScore}% Match</span>
                      <span>{rel.runtimeDisplay}</span>
                    </div>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold text-white truncate">{rel.title}</h4>
                      <p className="text-[11px] text-neutral-400 line-clamp-2 mt-1">
                        {rel.overview}
                      </p>
                    </div>
                    <div className="text-[11px] text-neutral-500 font-mono-code">
                      {rel.year} · {rel.genres.slice(0, 2).join(' · ')}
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

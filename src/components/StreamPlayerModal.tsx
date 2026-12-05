import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Play,
  ThumbsUp,
  Clock,
  Film,
  Keyboard,
  Sliders,
} from 'lucide-react';
import {
  buildArchiveEmbedUrl,
  buildArchiveDetailsUrl,
  type ArchiveMovie,
} from '../data/catalog';
import { ResilientPoster } from './ResilientPoster';

interface StreamPlayerModalProps {
  movie: ArchiveMovie | null;
  allMovies: ArchiveMovie[];
  isInWatchlist: boolean;
  isLiked: boolean;
  onToggleWatchlist: (movie: ArchiveMovie) => void;
  onToggleLike: (movie: ArchiveMovie) => void;
  onSelectWatchNext: (movie: ArchiveMovie) => void;
  onClose: () => void;
}

export const StreamPlayerModal: React.FC<StreamPlayerModalProps> = ({
  movie,
  allMovies,
  isInWatchlist,
  isLiked,
  onToggleWatchlist,
  onToggleLike,
  onSelectWatchNext,
  onClose,
}) => {
  const [customIdentifier, setCustomIdentifier] = useState<string>(movie?.identifier || '');
  const [focusedNextIdx, setFocusedNextIdx] = useState<number>(0);

  useEffect(() => {
    if (movie) {
      setCustomIdentifier(movie.identifier);
      setFocusedNextIdx(0);
    }
  }, [movie]);

  const watchNextList = useMemo(() => {
    if (!movie) return [];
    const sameGenre = allMovies.filter(
      (m) => m.id !== movie.id && m.genres.some((g) => movie.genres.includes(g))
    );
    const others = allMovies.filter((m) => m.id !== movie.id && !sameGenre.includes(m));
    return [...sameGenre, ...others].slice(0, 6);
  }, [movie, allMovies]);

  // Keyboard & TV-remote friendly navigation (Escape to close, Left/Right arrows to select Watch Next, Enter to launch)
  useEffect(() => {
    if (!movie) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        document.activeElement.tagName.toLowerCase() === 'input'
      ) {
        return;
      }
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setFocusedNextIdx((prev) =>
          watchNextList.length > 0 ? (prev + 1) % watchNextList.length : 0
        );
      } else if (e.key === 'ArrowLeft') {
        setFocusedNextIdx((prev) =>
          watchNextList.length > 0
            ? (prev - 1 + watchNextList.length) % watchNextList.length
            : 0
        );
      } else if (e.key === 'Enter' && watchNextList[focusedNextIdx]) {
        onSelectWatchNext(watchNextList[focusedNextIdx]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movie, watchNextList, focusedNextIdx, onClose, onSelectWatchNext]);

  if (!movie) return null;

  const activeIdentifier = customIdentifier.trim() || movie.identifier;
  const activeEmbedUrl = buildArchiveEmbedUrl(activeIdentifier, true);
  const activeDetailsUrl = buildArchiveDetailsUrl(activeIdentifier);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/95 backdrop-blur-md flex justify-center p-2 sm:p-5">
      <div className="relative w-full max-w-6xl bg-[#121212] border border-neutral-800 rounded-md overflow-hidden shadow-2xl my-auto">
        {/* Top Theater Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 bg-[#181818] border-b border-neutral-800">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[#E50914] font-display text-2xl tracking-wider shrink-0">
              NETSTREAM THEATER
            </span>
            <span className="text-neutral-600" aria-hidden="true">
              ·
            </span>
            <h2 className="text-base md:text-lg font-semibold text-white truncate">
              {movie.title}
            </h2>
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-neutral-400 font-mono-code shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#E50914]" />
              {movie.runtimeDisplay} · {movie.year} · {activeIdentifier}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWatchlist(movie)}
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
              onClick={() => onToggleLike(movie)}
              className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isLiked
                  ? 'bg-[#E50914]/20 border border-[#E50914] text-white'
                  : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
              }`}
            >
              <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'text-[#E50914] fill-current' : ''}`} />
              <span>{isLiked ? 'Liked' : 'Like'}</span>
            </button>

            <a
              href={activeDetailsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded bg-[#E50914] hover:bg-[#f6121d] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Archive.org Fallback</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close theater player"
              className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Full-Screen-Ready 16:9 Internet Archive Direct Embed Player (allowFullScreen, NO sandbox attribute) */}
        <div className="relative w-full aspect-video bg-black border-b border-neutral-800">
          <iframe
            key={activeEmbedUrl}
            src={activeEmbedUrl}
            title={`${movie.title} (${movie.year}) - Internet Archive Feature Player`}
            className="w-full h-full border-0"
            allowFullScreen
            referrerPolicy="no-referrer"
            allow="autoplay; fullscreen; picture-in-picture"
          />
        </div>

        {/* Direct Embed URL Readout + Custom Archive Identifier Override Bar */}
        <div className="px-5 py-3 bg-[#181818] border-b border-neutral-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-neutral-400 font-medium">Direct Stream URL:</span>
            <code className="px-2.5 py-1 rounded bg-black/80 border border-neutral-800 text-emerald-400 font-mono-code">
              {activeEmbedUrl}
            </code>
            <a
              href={activeDetailsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-300 hover:text-white underline font-mono-code"
            >
              archive.org/details/{activeIdentifier}
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
            <label className="text-xs text-neutral-400 whitespace-nowrap">
              Archive ID Override:
            </label>
            <input
              type="text"
              value={customIdentifier}
              onChange={(e) => setCustomIdentifier(e.target.value)}
              placeholder="his_girl_friday"
              className="w-44 px-2.5 py-1 rounded bg-[#101010] border border-neutral-700 text-xs text-white font-mono-code focus:outline-none focus:border-[#E50914]"
            />
            {customIdentifier !== movie.identifier && (
              <button
                type="button"
                onClick={() => setCustomIdentifier(movie.identifier)}
                className="text-xs text-neutral-400 hover:text-white underline cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Movie Synopsis + Watch Next Recommendation Bar (Keyboard / TV-Remote Friendly) */}
        <div className="p-5 space-y-5 bg-[#141414]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-800/80">
            <div className="space-y-1 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400 font-mono-code">
                <span className="text-emerald-400 font-semibold">{movie.matchScore}% Match</span>
                <span aria-hidden="true">·</span>
                <span>{movie.year}</span>
                <span aria-hidden="true">·</span>
                <span>{movie.runtimeDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>Directed by {movie.director}</span>
                <span aria-hidden="true">·</span>
                <span>{movie.genres.join(' · ')}</span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {movie.overview}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-neutral-400 shrink-0 bg-[#1b1b1b] px-3 py-2 rounded border border-neutral-800">
              <Keyboard className="w-4 h-4 text-[#E50914] shrink-0" />
              <span>
                Remote / Keys: <strong className="text-neutral-200">← / →</strong> select Watch
                Next · <strong className="text-neutral-200">Enter</strong> Play ·{' '}
                <strong className="text-neutral-200">Esc</strong> Exit
              </span>
            </div>
          </div>

          {/* Watch Next Bar */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-xl tracking-wide text-white flex items-center gap-2">
                <Film className="w-4 h-4 text-[#E50914]" />
                <span>Watch Next · Full-Length Feature Films (&gt; 1 Hour)</span>
              </h3>
              <span className="text-xs text-neutral-400">
                Click any movie or press Enter on highlighted card
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {watchNextList.map((nextMovie, idx) => {
                const isKeyboardFocused = idx === focusedNextIdx;
                return (
                  <button
                    key={nextMovie.id}
                    type="button"
                    onClick={() => onSelectWatchNext(nextMovie)}
                    onMouseEnter={() => setFocusedNextIdx(idx)}
                    className={`group text-left rounded overflow-hidden bg-[#1b1b1b] border transition-all cursor-pointer flex flex-col ${
                      isKeyboardFocused
                        ? 'border-[#E50914] ring-1 ring-[#E50914] -translate-y-0.5'
                        : 'border-neutral-800 hover:border-neutral-600'
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900">
                      <ResilientPoster
                        src={nextMovie.posterUrl}
                        alt={nextMovie.title}
                        title={nextMovie.title}
                        subtitle={nextMovie.runtimeDisplay}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-9 h-9 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-lg">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute bottom-2 left-2 right-2">
                        <p className="text-xs font-semibold text-white truncate">
                          {nextMovie.title}
                        </p>
                        <p className="text-[10px] text-neutral-300 font-mono-code">
                          {nextMovie.year} · {nextMovie.runtimeDisplay}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

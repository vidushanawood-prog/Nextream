import React, { useState } from 'react';
import { Film } from 'lucide-react';

interface ResilientPosterProps {
  src: string;
  alt: string;
  title: string;
  subtitle?: string;
  className?: string;
}

export const ResilientPoster: React.FC<ResilientPosterProps> = ({
  src,
  alt,
  title,
  subtitle,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-between p-5 bg-gradient-to-br from-[#232323] via-[#181818] to-[#0c0c0c] text-center select-none overflow-hidden ${className}`}
      >
        <div className="w-full flex items-center justify-between text-[11px] text-neutral-500 font-mono-code">
          <span>NETSTREAM</span>
          {subtitle && <span>{subtitle}</span>}
        </div>
        <div className="flex flex-col items-center gap-2.5 my-auto px-2">
          <div className="w-10 h-10 rounded-full bg-[#E50914]/15 flex items-center justify-center text-[#E50914]">
            <Film className="w-5 h-5" />
          </div>
          <p className="font-display text-xl tracking-wide text-neutral-100 line-clamp-2">
            {title}
          </p>
        </div>
        <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-[#E50914]/50 to-transparent" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

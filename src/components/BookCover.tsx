import { useState } from 'react';
import type { CoverMotif, CoverStyleTheme } from '../types/bookstore';
import { isSafeAssetUrl } from '../utils/bookstoreLogic';

interface BookCoverProps {
  title: string;
  authorName: string;
  category: string;
  coverImage?: string;
  coverTheme: CoverStyleTheme;
  coverMotif: CoverMotif;
  volumeNumber?: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const THEME_PALETTES: Record<
  CoverStyleTheme,
  { bg: string; accent: string; border: string; text: string; muted: string }
> = {
  forest: {
    bg: 'from-[#1B4332] via-[#224F3B] to-[#122D21]',
    accent: '#D8C39E',
    border: 'border-[#D8C39E]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#D8C39E]/85',
  },
  burgundy: {
    bg: 'from-[#64222B] via-[#7C2D36] to-[#46161D]',
    accent: '#E9D5B5',
    border: 'border-[#E9D5B5]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#E9D5B5]/85',
  },
  ochre: {
    bg: 'from-[#8E5B24] via-[#A66E2E] to-[#694118]',
    accent: '#FBF4E4',
    border: 'border-[#FBF4E4]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#FBF4E4]/85',
  },
  slate: {
    bg: 'from-[#28363F] via-[#344651] to-[#1B252B]',
    accent: '#D8CBB8',
    border: 'border-[#D8CBB8]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#D8CBB8]/85',
  },
  indigo: {
    bg: 'from-[#1F2A44] via-[#2B3A5E] to-[#151D31]',
    accent: '#E2C690',
    border: 'border-[#E2C690]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#E2C690]/85',
  },
  terracotta: {
    bg: 'from-[#8E4735] via-[#A45642] to-[#6B3325]',
    accent: '#F6E8D5',
    border: 'border-[#F6E8D5]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#F6E8D5]/85',
  },
  espresso: {
    bg: 'from-[#3B2A23] via-[#4D372E] to-[#261A15]',
    accent: '#DFC9A6',
    border: 'border-[#DFC9A6]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#DFC9A6]/85',
  },
  sage: {
    bg: 'from-[#3B5246] via-[#4A6557] to-[#2B3D34]',
    accent: '#EFE4D2',
    border: 'border-[#EFE4D2]/35',
    text: 'text-[#FBF8F3]',
    muted: 'text-[#EFE4D2]/85',
  },
};

function MotifIllustration({ motif, color }: { motif: CoverMotif; color: string }) {
  switch (motif) {
    case 'celestial':
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <circle cx="60" cy="40" r="22" stroke={color} strokeWidth="1.2" />
          <ellipse cx="60" cy="40" rx="44" ry="12" transform="rotate(-18 60 40)" stroke={color} strokeWidth="1" />
          <circle cx="24" cy="22" r="2.2" fill={color} />
          <circle cx="96" cy="20" r="1.6" fill={color} />
          <circle cx="88" cy="60" r="2" fill={color} />
        </svg>
      );
    case 'botanical':
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <path d="M60 70 V16" stroke={color} strokeWidth="1.2" />
          <path d="M60 52 C42 48 36 34 40 24 C50 28 58 38 60 52Z" stroke={color} strokeWidth="1.1" />
          <path d="M60 42 C78 38 84 24 80 14 C70 18 62 28 60 42Z" stroke={color} strokeWidth="1.1" />
          <path d="M60 60 C74 58 84 48 86 40 C74 42 66 49 60 60Z" stroke={color} strokeWidth="1.1" />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <path d="M32 70 V38 A28 28 0 0 1 88 38 V70" stroke={color} strokeWidth="1.2" />
          <path d="M44 70 V40 A16 16 0 0 1 76 40 V70" stroke={color} strokeWidth="1" />
          <line x1="22" y1="70" x2="98" y2="70" stroke={color} strokeWidth="1.2" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <path d="M16 34 Q34 20 52 34 T88 34 T106 34" stroke={color} strokeWidth="1.2" />
          <path d="M16 48 Q34 34 52 48 T88 48 T106 48" stroke={color} strokeWidth="1.2" />
          <circle cx="60" cy="18" r="7" stroke={color} strokeWidth="1.1" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <circle cx="60" cy="40" r="26" stroke={color} strokeWidth="1.1" />
          <path d="M60 10 L66 40 L60 70 L54 40 Z" stroke={color} strokeWidth="1.1" />
          <path d="M30 40 L60 34 L90 40 L60 46 Z" stroke={color} strokeWidth="1.1" />
        </svg>
      );
    case 'ink':
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <circle cx="60" cy="40" r="24" stroke={color} strokeWidth="2" strokeDasharray="110 18" />
          <path d="M26 56 L94 24" stroke={color} strokeWidth="1.6" />
          <path d="M40 62 L82 42" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'quill':
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <path d="M84 14 C64 18 46 34 38 66 C56 54 74 42 84 14 Z" stroke={color} strokeWidth="1.2" />
          <path d="M32 70 L76 24" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'geometric':
    default:
      return (
        <svg viewBox="0 0 120 80" className="w-20 h-14 mx-auto opacity-85" fill="none" aria-hidden="true">
          <rect x="38" y="18" width="44" height="44" transform="rotate(45 60 40)" stroke={color} strokeWidth="1.2" />
          <rect x="44" y="24" width="32" height="32" stroke={color} strokeWidth="1" />
          <circle cx="60" cy="40" r="5" fill={color} />
        </svg>
      );
  }
}

export function BookCover({
  title,
  authorName,
  category,
  coverImage,
  coverTheme,
  coverMotif,
  volumeNumber,
  className = '',
  size = 'md',
}: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = THEME_PALETTES[coverTheme] ?? THEME_PALETTES.forest;
  const hasValidImage = Boolean(coverImage && isSafeAssetUrl(coverImage) && !imgFailed);

  if (hasValidImage) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-[4px] bg-[#231F1D] book-spine-shadow select-none ${className}`}
      >
        <img
          src={coverImage}
          alt={`Cover artwork for ${title} by ${authorName}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/35 pointer-events-none"
          aria-hidden="true"
        />
        <div className="absolute inset-0 flex flex-col justify-between p-3.5 sm:p-4 text-[#FBF8F3] pointer-events-none">
          <div className="flex items-center justify-between text-[10px] tracking-wider uppercase text-[#FBF8F3]/85">
            <span className="truncate">{category}</span>
            {volumeNumber ? <span className="tabular-nums font-semibold">Vol. {volumeNumber}</span> : null}
          </div>
          <div>
            <p
              className={`font-serif font-semibold leading-tight drop-shadow-sm ${
                size === 'lg'
                  ? 'text-2xl sm:text-3xl'
                  : size === 'sm'
                    ? 'text-xs'
                    : 'text-base sm:text-lg'
              }`}
            >
              {title}
            </p>
            <p
              className={`mt-1 text-[#FBF8F3]/90 truncate ${
                size === 'lg' ? 'text-sm' : size === 'sm' ? 'text-[10px]' : 'text-xs'
              }`}
            >
              {authorName}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-[4px] bg-gradient-to-br ${palette.bg} book-spine-shadow select-none ${className}`}
      role="img"
      aria-label={`Book cover for ${title} by ${authorName}`}
    >
      <div
        className={`absolute inset-2.5 sm:inset-3 border ${palette.border} flex flex-col justify-between p-3 sm:p-4 text-center`}
      >
        <div className={`text-[10px] tracking-widest uppercase truncate ${palette.muted}`}>
          {volumeNumber ? `Volume ${volumeNumber} · ${category}` : category}
        </div>

        <div className="my-auto py-1">
          {size !== 'sm' ? <MotifIllustration motif={coverMotif} color={palette.accent} /> : null}
          <p
            className={`font-serif font-semibold leading-snug mt-2 ${palette.text} ${
              size === 'lg'
                ? 'text-2xl sm:text-3xl'
                : size === 'sm'
                  ? 'text-xs line-clamp-3'
                  : 'text-base sm:text-lg line-clamp-3'
            }`}
          >
            {title}
          </p>
        </div>

        <div>
          <div className="w-8 h-px mx-auto mb-1.5 opacity-40" style={{ backgroundColor: palette.accent }} />
          <p
            className={`truncate font-medium ${palette.muted} ${
              size === 'lg' ? 'text-sm' : size === 'sm' ? 'text-[10px]' : 'text-xs'
            }`}
          >
            {authorName}
          </p>
        </div>
      </div>
    </div>
  );
}

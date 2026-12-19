import React from 'react';
import { TEAM_COLOURS_2026 } from '../domain/constants';
import type { DriverInfo } from '../domain/types';

interface DriverBadgeProps {
  acronym?: string | null;
  driversMap?: Record<string, DriverInfo>;
  hitState?: 'exact' | 'partial' | 'miss' | 'neutral';
  variant?: 'default' | 'vr' | 'maz';
  size?: 'sm' | 'md';
}

export const DriverBadge: React.FC<DriverBadgeProps> = ({
  acronym,
  driversMap,
  hitState = 'neutral',
  variant = 'default',
  size = 'md',
}) => {
  const code = (acronym || '-').toUpperCase();
  const teamColor = driversMap?.[code]?.teamColour ?? TEAM_COLOURS_2026[code] ?? '#52525b';

  const ringClass =
    hitState === 'exact'
      ? 'ring-1 ring-emerald-400/80 bg-emerald-500/15 text-emerald-200'
      : hitState === 'partial'
        ? 'ring-1 ring-amber-400/75 bg-amber-500/15 text-amber-200'
        : hitState === 'miss'
          ? 'bg-zinc-900/80 text-zinc-400 opacity-75'
          : 'bg-zinc-900/95 text-zinc-100';

  const variantAccent =
    variant === 'vr'
      ? 'text-fuchsia-300'
      : variant === 'maz'
        ? 'text-amber-300'
        : '';

  const sizeClass =
    size === 'sm' ? 'px-1.5 py-0.5 text-[11px] gap-1' : 'px-2 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded font-mono-f1 font-bold tracking-wider border border-white/10 ${ringClass} ${variantAccent} ${sizeClass}`}
      style={{ borderLeftWidth: '3px', borderLeftColor: teamColor }}
      title={driversMap?.[code]?.fullName ?? code}
    >
      <span>{code}</span>
      {hitState === 'exact' && <span className="text-[9px] text-emerald-400">●</span>}
      {hitState === 'partial' && <span className="text-[9px] text-amber-400">◐</span>}
    </span>
  );
};

interface PilotCodeBadgeProps {
  code: string;
  accentColor?: string;
  photoURL?: string | null;
  highlight?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const PilotCodeBadge: React.FC<PilotCodeBadgeProps> = ({
  code,
  accentColor = '#E10600',
  photoURL,
  highlight = false,
  size = 'md',
}) => {
  const sz =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs'
      : size === 'lg'
        ? 'px-3 py-1.5 text-base'
        : 'px-2.5 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md font-mono-f1 font-extrabold tracking-[0.14em] uppercase border transition-colors ${
        highlight
          ? 'bg-[#e10600]/20 border-[#e10600]/60 text-white'
          : 'bg-zinc-900/90 border-white/10 text-zinc-100'
      } ${sz}`}
      style={{ borderLeftWidth: '4px', borderLeftColor: accentColor }}
    >
      {photoURL ? (
        <img
          src={photoURL}
          alt={code}
          className="h-4 w-4 rounded-full object-cover ring-1 ring-white/20"
          referrerPolicy="no-referrer"
        />
      ) : null}
      <span>{(code || '???').toUpperCase()}</span>
    </span>
  );
};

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

  const stateClass =
    hitState === 'exact'
      ? 'bg-emerald-500/12 text-emerald-200 border-emerald-500/35'
      : hitState === 'partial'
        ? 'bg-amber-500/12 text-amber-200 border-amber-500/35'
        : hitState === 'miss'
          ? 'bg-white/[0.02] text-zinc-500 border-white/[0.06]'
          : 'bg-[#18181f] text-zinc-100 border-white/[0.08]';

  const variantAccent =
    variant === 'vr'
      ? 'text-fuchsia-300'
      : variant === 'maz'
        ? 'text-amber-300'
        : '';

  const sizeClass =
    size === 'sm' ? 'px-1.5 py-0.5 text-[11px] gap-1' : 'px-2 py-0.5 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-[4px] font-mono-f1 font-bold tracking-wider border ${stateClass} ${variantAccent} ${sizeClass}`}
      style={{ borderLeftWidth: '3px', borderLeftColor: teamColor }}
      title={driversMap?.[code]?.fullName ?? code}
    >
      <span>{code}</span>
      {hitState === 'exact' && <span className="text-[8px] text-emerald-400">●</span>}
      {hitState === 'partial' && <span className="text-[8px] text-amber-400">◐</span>}
    </span>
  );
};

interface PilotCodeBadgeProps {
  code?: string | null;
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
        ? 'px-3 py-1 text-base'
        : 'px-2.5 py-0.5 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] font-mono-f1 font-bold tracking-[0.14em] uppercase ${
        highlight ? 'bg-white/[0.08] text-white' : 'bg-white/[0.04] text-zinc-100'
      } ${sz}`}
      style={{ borderLeft: `3px solid ${accentColor}` }}
    >
      {photoURL ? (
        <img
          src={photoURL}
          alt={code || ''}
          className="h-3.5 w-3.5 rounded-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : null}
      <span>{(code || '???').toUpperCase()}</span>
    </span>
  );
};

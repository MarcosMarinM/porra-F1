import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { getLocaleForLang, type TranslateFn } from '../domain/i18n';

interface CountdownGantryProps {
  lockAtUtc?: string | null;
  label?: string;
  compact?: boolean;
  t: TranslateFn;
  lang: string;
}

function formatRemaining(ms: number) {
  if (ms <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, locked: true };
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, locked: false };
}

export const CountdownGantry: React.FC<CountdownGantryProps> = ({
  lockAtUtc,
  label,
  compact = false,
  t,
  lang,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!lockAtUtc) return null;
  const targetMs = Date.parse(lockAtUtc);
  if (Number.isNaN(targetMs)) return null;

  const diff = targetMs - now;
  const rem = formatRemaining(diff);

  let litLights = 0;
  if (!rem.locked) {
    const mins = diff / 60000;
    if (mins < 15) litLights = 5;
    else if (mins < 60) litLights = 4;
    else if (mins < 360) litLights = 3;
    else if (mins < 1440) litLights = 2;
    else litLights = 1;
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  const timerText = `${rem.days > 0 ? `${rem.days}d ` : ''}${pad(rem.hours)}:${pad(rem.minutes)}:${pad(rem.seconds)}`;

  if (compact) {
    return (
      <span className="inline-flex items-center gap-2 font-mono-f1 text-xs font-semibold text-zinc-300">
        {rem.locked ? (
          <>
            <Lock className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-zinc-500">{t('countdown_closed_short')}</span>
          </>
        ) : (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-[#e10600]" />
            <span>{timerText}</span>
          </>
        )}
      </span>
    );
  }

  const localTimeStr = new Date(targetMs).toLocaleString(getLocaleForLang(lang), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="pt-3.5 mt-3.5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => {
            const on = !rem.locked && n <= litLights;
            return (
              <span
                key={n}
                className={`h-2 w-2 rounded-full ${
                  on ? 'bg-[#e10600]' : rem.locked ? 'bg-zinc-600' : 'bg-zinc-800'
                }`}
              />
            );
          })}
        </div>
        <span className="text-xs text-zinc-400">
          {label || t('countdown_auto_lock')} ·{' '}
          <span className="text-zinc-200 font-medium" title={localTimeZone}>
            {localTimeStr}
          </span>
        </span>
      </div>

      {rem.locked ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-mono-f1 font-semibold text-zinc-400">
          <Lock className="w-3.5 h-3.5 text-[#e10600]" />
          <span>{t('countdown_bets_closed')}</span>
        </span>
      ) : (
        <div className="font-mono-f1 text-sm font-bold tracking-wider text-white">
          <span className="text-zinc-500 text-xs font-normal mr-2">{t('countdown_closes_in')}</span>
          <span>{timerText}</span>
        </div>
      )}
    </div>
  );
};

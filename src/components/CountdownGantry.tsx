import React, { useEffect, useState } from 'react';
import { Lock, Timer } from 'lucide-react';

interface CountdownGantryProps {
  lockAtUtc?: string | null;
  label?: string;
  compact?: boolean;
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

  // Light up 1..5 red gantry lights as deadline approaches (<48h, <24h, <6h, <1h, <15m)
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
  const localTimeStr = new Date(targetMs).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-mono-f1 font-bold border ${
          rem.locked
            ? 'bg-zinc-900 border-zinc-700 text-zinc-400'
            : 'bg-[#e10600]/15 border-[#e10600]/45 text-red-200'
        }`}
      >
        {rem.locked ? <Lock className="w-3.5 h-3.5" /> : <Timer className="w-3.5 h-3.5 text-[#e10600]" />}
        {rem.locked
          ? 'CERRADA'
          : `${rem.days > 0 ? `${rem.days}d ` : ''}${pad(rem.hours)}:${pad(rem.minutes)}:${pad(rem.seconds)}`}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-black/55 border border-white/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          {/* 5-Light F1 Gantry */}
          <div className="flex items-center gap-1.5 bg-zinc-950 px-2 py-1 rounded-md border border-white/10">
            {[1, 2, 3, 4, 5].map((n) => {
              const on = !rem.locked && n <= litLights;
              return (
                <span
                  key={n}
                  className={`h-2.5 w-2.5 rounded-full transition-all ${
                    on
                      ? 'bg-[#e10600] shadow-[0_0_10px_#e10600]'
                      : rem.locked
                        ? 'bg-emerald-500/40'
                        : 'bg-zinc-800'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-[11px] uppercase tracking-widest text-zinc-400 font-bold">
            {label || (rem.locked ? 'Lights Out · Cierre automático' : 'Cierre automático al inicio oficial')}
          </span>
        </div>
        <p className="text-xs text-zinc-400">
          Inicio oficial: <span className="text-zinc-200 font-semibold">{localTimeStr}</span>
        </p>
      </div>

      {rem.locked ? (
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-300 font-mono-f1 text-xs font-bold">
          <Lock className="w-4 h-4 text-[#e10600]" />
          <span>PORRAS CERRADAS</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 font-mono-f1">
          {[
            { v: pad(rem.days), u: 'D' },
            { v: pad(rem.hours), u: 'H' },
            { v: pad(rem.minutes), u: 'M' },
            { v: pad(rem.seconds), u: 'S' },
          ].map((item, i) => (
            <React.Fragment key={item.u}>
              <div className="bg-zinc-900/95 border border-white/10 rounded-lg px-2.5 py-1.5 text-center min-w-[46px]">
                <div className="text-base font-extrabold text-white leading-none">{item.v}</div>
                <div className="text-[9px] text-zinc-500 mt-0.5">{item.u}</div>
              </div>
              {i < 3 && <span className="text-zinc-600 font-bold">:</span>}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};

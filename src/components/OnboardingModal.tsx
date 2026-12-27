import React, { useEffect, useState } from 'react';
import { Check, LogOut, X } from 'lucide-react';
import { isValidPilotCode, PILOT_ACCENT_PRESETS } from '../domain/constants';
import type { TranslateFn } from '../domain/i18n';
import { PilotCodeBadge } from './DriverBadge';

interface OnboardingModalProps {
  email: string;
  displayName: string;
  photoURL?: string | null;
  initialCode?: string;
  initialColor?: string;
  isEdit?: boolean;
  t: TranslateFn;
  checkCodeAvailable?: (code: string) => Promise<boolean>;
  onCancel?: () => void;
  onSignOut?: () => void;
  onSave: (data: { pilotCode: string; accentColor: string; displayName: string }) => Promise<void>;
}

function sanitizePilotInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, '')
    .slice(0, 3);
}

function suggestCodeFromName(displayName: string): string {
  // Preserve Ñ while stripping diacritics from vowels (Á -> A, É -> E, etc.)
  const protectedEnye = (displayName || 'PILOTO')
    .replace(/ñ/g, '__ENYE__')
    .replace(/Ñ/g, '__ENYE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENYE__/g, 'Ñ')
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, '');
  return (protectedEnye + 'F1X').replace(/[^A-ZÑ]/g, '').slice(0, 3);
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  email,
  displayName,
  initialCode = '',
  initialColor = PILOT_ACCENT_PRESETS[0],
  isEdit = false,
  t,
  checkCodeAvailable,
  onCancel,
  onSignOut,
  onSave,
}) => {
  const suggested = initialCode ? sanitizePilotInput(initialCode) : suggestCodeFromName(displayName);

  const [code, setCode] = useState(suggested);
  const [name, setName] = useState(displayName);
  const [color, setColor] = useState(initialColor);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<'idle' | 'checking' | 'available' | 'taken'>(
    'idle'
  );

  const cleanCode = sanitizePilotInput(code);
  const valid = isValidPilotCode(cleanCode);
  const initialClean = sanitizePilotInput(initialCode);

  useEffect(() => {
    if (!valid || !checkCodeAvailable) {
      setAvailability('idle');
      return;
    }
    if (initialClean && cleanCode === initialClean) {
      setAvailability('available');
      return;
    }
    let cancelled = false;
    setAvailability('checking');
    const timer = window.setTimeout(() => {
      checkCodeAvailable(cleanCode)
        .then((ok) => {
          if (!cancelled) setAvailability(ok ? 'available' : 'taken');
        })
        .catch(() => {
          if (!cancelled) setAvailability('idle');
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cleanCode, valid, initialClean, checkCodeAvailable]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setError(t('profile_code_invalid'));
      return;
    }
    if (availability === 'taken') {
      setError(t('err_pilot_code_taken', { code: cleanCode }));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        pilotCode: cleanCode,
        accentColor: color,
        displayName: name.trim() || displayName,
      });
    } catch (err: unknown) {
      setError((err as Error).message || t('profile_save_error'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="f1-panel max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {isEdit ? t('profile_edit_title') : t('profile_setup_title')}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">{email}</p>
          </div>
          {isEdit && onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : !isEdit && onSignOut ? (
            <button
              type="button"
              onClick={onSignOut}
              className="p-1.5 rounded text-zinc-400 hover:text-white cursor-pointer"
              title={t('logout')}
              aria-label={t('logout')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-2">
              {t('profile_code_label')}
            </label>
            <div className="flex items-center gap-4">
              <input
                type="text"
                value={cleanCode}
                onChange={(e) => {
                  setCode(sanitizePilotInput(e.target.value));
                  setError(null);
                }}
                maxLength={3}
                placeholder="MRM"
                autoFocus
                className={`w-28 text-center font-mono-f1 text-2xl font-bold tracking-[0.22em] uppercase bg-[#0b0b0e] border rounded-md py-2 text-white outline-none ${
                  availability === 'taken'
                    ? 'border-red-500/70'
                    : availability === 'available'
                      ? 'border-emerald-500/50'
                      : 'border-white/15 focus:border-white/40'
                }`}
              />
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span>{t('profile_preview')}</span>
                <PilotCodeBadge code={cleanCode.padEnd(3, '_')} accentColor={color} size="md" />
              </div>
            </div>
            {availability === 'taken' && (
              <p className="text-xs text-red-400 mt-2">
                {t('err_pilot_code_taken', { code: cleanCode })}
              </p>
            )}
            {availability === 'available' && cleanCode !== initialClean && (
              <p className="text-xs text-emerald-400 mt-2 inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>{t('profile_code_available')}</span>
              </p>
            )}
            <p className="text-xs text-zinc-500 mt-2">{t('profile_code_help')}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              {t('profile_name_label')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md px-3 py-2 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-2">
              {t('profile_color_label')}
            </label>
            <div className="flex flex-wrap gap-2">
              {PILOT_ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setColor(preset)}
                  className={`w-7 h-7 rounded flex items-center justify-center transition-opacity cursor-pointer ${
                    color === preset ? 'ring-2 ring-white opacity-100' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: preset }}
                  title={preset}
                >
                  {color === preset && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-md bg-red-500/10 border border-red-500/25 text-red-200 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!valid || saving || availability === 'taken'}
            className="w-full py-2.5 rounded-md bg-[#e10600] hover:bg-[#c90500] disabled:opacity-40 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            {saving
              ? t('profile_saving')
              : isEdit
                ? t('profile_save_changes')
                : t('profile_confirm_go')}
          </button>
        </form>
      </div>
    </div>
  );
};

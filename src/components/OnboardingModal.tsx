import React, { useState } from 'react';
import { Check, ShieldCheck, Sparkles, X } from 'lucide-react';
import { isValidPilotCode, PILOT_ACCENT_PRESETS } from '../domain/constants';
import { PilotCodeBadge } from './DriverBadge';

interface OnboardingModalProps {
  email: string;
  displayName: string;
  photoURL?: string | null;
  initialCode?: string;
  initialColor?: string;
  isEdit?: boolean;
  onCancel?: () => void;
  onSave: (data: { pilotCode: string; accentColor: string; displayName: string }) => Promise<void>;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  email,
  displayName,
  photoURL,
  initialCode = '',
  initialColor = PILOT_ACCENT_PRESETS[0],
  isEdit = false,
  onCancel,
  onSave,
}) => {
  const suggested =
    initialCode ||
    (
      (displayName || 'PILOTO')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z]/g, '')
        .toUpperCase() + 'F1X'
    )
      .replace(/[^A-Z]/g, '')
      .slice(0, 3);

  const [code, setCode] = useState(suggested.slice(0, 3));
  const [name, setName] = useState(displayName);
  const [color, setColor] = useState(initialColor);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanCode = code.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
  const valid = isValidPilotCode(cleanCode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setError('Introduce exactamente 3 letras mayúsculas (A-Z), como en la torre de tiempos de F1.');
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
      setError((err as Error).message || 'No se pudo guardar tu Superlicencia.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="f1-card rounded-2xl max-w-md w-full overflow-hidden border border-[#e10600]/40">
        <div className="f1-stripes px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#e10600] text-xs font-extrabold tracking-[0.2em] uppercase">
              <ShieldCheck className="w-4 h-4" />
              <span>FIA Superlicencia</span>
            </div>
            <h2 className="text-xl font-black text-white mt-0.5">
              {isEdit ? 'Editar perfil de piloto' : 'Crea tu identidad de piloto'}
            </h2>
          </div>
          {isEdit && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Google Auth identity */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-black/40 border border-white/10">
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName}
                className="w-10 h-10 rounded-full ring-2 ring-white/15"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center font-mono-f1 font-bold text-white"
                style={{ backgroundColor: color }}
              >
                {cleanCode || 'F1'}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs text-zinc-400">Sesión vinculada con Google</div>
              <div className="text-sm font-bold text-white truncate">{email}</div>
            </div>
          </div>

          {/* 3-Letter Pilot Code */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-300 mb-2">
              Código de piloto (3 letras mayúsculas · cosmético)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="text"
                value={cleanCode}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3));
                  setError(null);
                }}
                maxLength={3}
                placeholder="MRM"
                autoFocus
                className="w-32 text-center font-mono-f1 text-3xl font-black tracking-[0.25em] uppercase bg-black/70 border-2 border-white/15 focus:border-[#e10600] rounded-xl py-2.5 text-white outline-none transition-colors"
              />
              <div className="flex-1">
                <div className="text-[11px] text-zinc-400 mb-1.5">Vista previa en torre F1:</div>
                <PilotCodeBadge
                  code={cleanCode.padEnd(3, '_')}
                  accentColor={color}
                  photoURL={photoURL}
                  size="lg"
                />
              </div>
            </div>
            <p className="text-[11px] text-zinc-500 mt-2">
              Tu acceso siempre será tu cuenta de Google. Este código de 3 letras es solo cosmético
              y puedes cambiarlo cuando quieras.
            </p>
          </div>

          {/* Display name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-300 mb-1.5">
              Nombre visible
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className="w-full bg-black/60 border border-white/10 focus:border-[#e10600] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          {/* Accent colour */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-300 mb-2">
              Color de tu escudería personal
            </label>
            <div className="flex flex-wrap gap-2">
              {PILOT_ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setColor(preset)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform ${
                    color === preset ? 'scale-110 ring-2 ring-white' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: preset }}
                  title={preset}
                >
                  {color === preset && <Check className="w-4 h-4 text-black stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!valid || saving}
            className="w-full py-3 rounded-xl bg-[#e10600] hover:bg-[#ff190f] disabled:opacity-40 text-white font-black tracking-wider uppercase text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Confirmar y salir a pista'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

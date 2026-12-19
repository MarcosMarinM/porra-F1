import React, { useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { getGpFlag, makeResultKey, SESSION_VALUES } from '../domain/constants';
import type {
  League,
  ResultOverride,
  SeasonData,
  SessionBetsDoc,
  SessionType,
  TranslationsBundle,
  UserProfile,
} from '../domain/types';
import { syncSeasonFromOpenF1Browser } from '../services/openf1';

interface AdminRaceControlProps {
  user: UserProfile;
  league: League | null;
  season: SeasonData;
  sessionBets: SessionBetsDoc[];
  onSeasonUpdated: (season: SeasonData) => Promise<void>;
  onSaveOverride: (gp: string, sesion: SessionType, ov: ResultOverride) => Promise<void>;
  onUploadTranslations: (bundle: Partial<TranslationsBundle>) => Promise<void>;
  onImportCsv: (csvText: string) => Promise<{ sessionsImported: number; rowsImported: number }>;
  onChangeYear: (year: number) => void;
}

export const AdminRaceControl: React.FC<AdminRaceControlProps> = ({
  user,
  league,
  season,
  sessionBets,
  onSeasonUpdated,
  onSaveOverride,
  onUploadTranslations,
  onImportCsv,
  onChangeYear,
}) => {
  const [syncing, setSyncing] = useState(false);
  const [syncLog, setSyncLog] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [ovGp, setOvGp] = useState(season.calendar[0] ?? '');
  const [ovSes, setOvSes] = useState<SessionType>('Carrera');
  const existingKey = makeResultKey(ovGp, ovSes);
  const existingRes = season.results[existingKey];
  const [ovTop5, setOvTop5] = useState<string>(existingRes?.posiciones?.slice(0, 5).join(', ') ?? '');
  const [ovVr, setOvVr] = useState<string>(existingRes?.vueltaRapida ?? '');
  const [ovMaz, setOvMaz] = useState<string>(existingRes?.mazepin ?? '');
  const [ovNote, setOvNote] = useState<string>(existingRes?.overrideNote ?? '');

  const loadSelectedResultIntoForm = (gp: string, ses: SessionType) => {
    const res = season.results[makeResultKey(gp, ses)];
    setOvTop5(res?.posiciones?.slice(0, 5).join(', ') ?? '');
    setOvVr(res?.vueltaRapida ?? '');
    setOvMaz(res?.mazepin ?? '');
    setOvNote(res?.overrideNote ?? '');
  };

  const handleOpenF1Sync = async () => {
    setSyncing(true);
    setStatusMsg(null);
    setSyncLog('Conectando con OpenF1...');
    try {
      const updated = await syncSeasonFromOpenF1Browser(
        season.year,
        season.overrides,
        (msg) => setSyncLog(msg)
      );
      await onSeasonUpdated(updated);
      setStatusMsg({
        type: 'ok',
        text: `Temporada ${updated.year} sincronizada: ${updated.calendar.length} GPs, ${updated.drivers.length} pilotos, ${Object.keys(updated.results).length} resultados.`,
      });
    } catch (err: unknown) {
      setStatusMsg({
        type: 'err',
        text: `Error OpenF1: ${(err as Error).message}`,
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleApplyOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const parsedTop5 = ovTop5
        .split(/[,\s]+/)
        .map((s) => s.trim().toUpperCase())
        .filter((s) => s.length === 3);

      await onSaveOverride(ovGp, ovSes, {
        posiciones: parsedTop5.length >= 5 ? parsedTop5 : undefined,
        vueltaRapida: ovSes === 'Carrera' && ovVr.trim() ? ovVr.trim().toUpperCase() : undefined,
        mazepin: ovSes === 'Carrera' && ovMaz.trim() ? ovMaz.trim().toUpperCase() : undefined,
        note: ovNote.trim() || 'Override manual',
        updatedAt: new Date().toISOString(),
        updatedBy: user.pilotCode,
      });
      setStatusMsg({
        type: 'ok',
        text: `Override guardado para ${ovGp} (${ovSes}).`,
      });
    } catch (err: unknown) {
      setStatusMsg({ type: 'err', text: (err as Error).message });
    }
  };

  const handleTranslationsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<TranslationsBundle>;
      await onUploadTranslations(parsed);
      setStatusMsg({
        type: 'ok',
        text: 'Traducciones privadas guardadas en Firestore (sin exponerlas en GitHub).',
      });
    } catch (err: unknown) {
      setStatusMsg({ type: 'err', text: `JSON inválido: ${(err as Error).message}` });
    }
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    try {
      const text = await file.text();
      const res = await onImportCsv(text);
      setStatusMsg({
        type: 'ok',
        text: `Importados ${res.rowsImported} pronósticos (${res.sessionsImported} sesiones) en "${league?.name}".`,
      });
    } catch (err: unknown) {
      setStatusMsg({ type: 'err', text: (err as Error).message });
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      league,
      season,
      sessionBets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `porra-f1-backup-${league?.id || 'global'}-${season.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {statusMsg && (
        <div
          className={`px-4 py-3 rounded-md text-sm border-l-2 ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-400 text-emerald-200'
              : 'bg-red-500/10 border-red-400 text-red-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Operations list */}
      <div className="f1-panel divide-y divide-white/[0.06] px-5">
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">Temporada activa</div>
            <div className="text-xs text-zinc-400">
              Cambia de temporada para consultar archivos históricos o arrancar el nuevo año.
            </div>
          </div>
          <div className="f1-segmented self-start">
            {[2023, 2024, 2025, 2026, 2027].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => onChangeYear(yr)}
                className={`px-3 py-1 font-mono-f1 text-xs font-semibold cursor-pointer ${
                  season.year === yr ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">Sincronizar con OpenF1</div>
            <div className="text-xs text-zinc-400">
              {syncLog ||
                'Actualiza calendario, horarios de cierre, fotos de pilotos y resultados finalizados.'}
            </div>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={handleOpenF1Sync}
            className="px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] disabled:opacity-40 text-white font-semibold text-xs inline-flex items-center gap-1.5 self-start cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Sincronizando...' : `Sincronizar ${season.year}`}</span>
          </button>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">Traducciones privadas</div>
            <div className="text-xs text-zinc-400">
              Sube tu `translations.json` a Firestore sin exponerlo en el repositorio.
            </div>
          </div>
          <label className="px-3.5 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer self-start">
            Subir JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleTranslationsFile}
              className="hidden"
            />
          </label>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">Importar CSV de Google Sheets</div>
            <div className="text-xs text-zinc-400">
              Vuelca el histórico de 2026 en la liga activa ({league?.name || 'ninguna'}).
            </div>
          </div>
          <label className="px-3.5 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer self-start">
            Elegir CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFile}
              disabled={!league}
              className="hidden"
            />
          </label>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">Copia de seguridad</div>
            <div className="text-xs text-zinc-400">
              Exporta liga, resultados y pronósticos completos en JSON.
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-3.5 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 self-start cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar JSON</span>
          </button>
        </div>
      </div>

      {/* Overrides Form */}
      <form onSubmit={handleApplyOverride} className="f1-panel p-5 space-y-4">
        <div className="pb-3 border-b border-white/[0.07]">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
            Overrides manuales (Mazepin, Vuelta Rápida y sanciones FIA)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">Gran Premio</label>
            <select
              value={ovGp}
              onChange={(e) => {
                setOvGp(e.target.value);
                loadSelectedResultIntoForm(e.target.value, ovSes);
              }}
              className="w-full bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-2 text-sm text-white outline-none"
            >
              {season.calendar.map((g) => (
                <option key={g} value={g} className="bg-[#121217]">
                  {getGpFlag(g)} {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">Sesión</label>
            <select
              value={ovSes}
              onChange={(e) => {
                const next = e.target.value as SessionType;
                setOvSes(next);
                loadSelectedResultIntoForm(ovGp, next);
              }}
              className="w-full bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-2 text-sm text-white outline-none"
            >
              {SESSION_VALUES.map((s) => (
                <option key={s} value={s} className="bg-[#121217]">
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              Top-5 oficial (5 códigos separados por coma)
            </label>
            <input
              type="text"
              value={ovTop5}
              onChange={(e) => setOvTop5(e.target.value.toUpperCase())}
              placeholder="NOR, VER, PIA, LEC, RUS"
              className="w-full bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-2 font-mono-f1 text-sm text-white outline-none"
            />
          </div>

          {ovSes === 'Carrera' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  Premio Mazepin
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={ovMaz}
                  onChange={(e) => setOvMaz(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                  placeholder="STR"
                  className="w-full bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-2 font-mono-f1 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  Vuelta rápida
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={ovVr}
                  onChange={(e) => setOvVr(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                  placeholder="NOR"
                  className="w-full bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-2 font-mono-f1 text-sm text-white outline-none"
                />
              </div>
            </>
          )}

          <div className={ovSes === 'Carrera' ? '' : 'md:col-span-3'}>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">Nota</label>
            <input
              type="text"
              value={ovNote}
              onChange={(e) => setOvNote(e.target.value)}
              placeholder="Ej. Abandono vuelta 1 / Sanción +5s"
              className="w-full bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-2 text-sm text-white outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs cursor-pointer"
          >
            Guardar override
          </button>
        </div>
      </form>
    </div>
  );
};

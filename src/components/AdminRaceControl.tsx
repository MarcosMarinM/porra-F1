import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Languages,
  RefreshCw,
  Shield,
  Sliders,
} from 'lucide-react';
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

  // Override editor state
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
        text: `Temporada ${updated.year} sincronizada: ${updated.calendar.length} GPs, ${updated.drivers.length} pilotos, ${Object.keys(updated.results).length} resultados oficiales.`,
      });
    } catch (err: unknown) {
      setStatusMsg({
        type: 'err',
        text: `Error sincronizando OpenF1: ${(err as Error).message}. (Durante una sesión en directo OpenF1 requiere token vía GitHub Actions).`,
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
        note: ovNote.trim() || 'Override manual Dirección de Carrera',
        updatedAt: new Date().toISOString(),
        updatedBy: user.pilotCode,
      });
      setStatusMsg({
        type: 'ok',
        text: `Override guardado para ${ovGp} (${ovSes}). Clasificación recalculada al instante.`,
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
        text: 'Traducciones privadas subidas a Firestore (config/translations) sin exponerlas en GitHub.',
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
        text: `Histórico importado en "${league?.name}": ${res.rowsImported} pronósticos en ${res.sessionsImported} sesiones.`,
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
    <div className="space-y-5">
      {statusMsg && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold border flex items-center gap-2 ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-red-500/15 border-red-500/40 text-red-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Top Row: OpenF1 Sync & Multi-Season */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="f1-card rounded-2xl p-5 space-y-4">
          <div className="f1-card-header pb-3 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#e10600]" />
              <span>Sincronización OpenF1 & Temporada</span>
            </h3>
            <div className="flex items-center gap-1.5">
              {[2026, 2027].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onChangeYear(yr)}
                  className={`px-3 py-1 rounded-lg font-mono-f1 text-xs font-black border cursor-pointer ${
                    season.year === yr
                      ? 'bg-[#e10600] border-[#e10600] text-white'
                      : 'bg-black/50 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            Descarga calendario, horarios exactos <span className="font-mono-f1 text-zinc-200">date_start</span>{' '}
            (bloqueo automático en servidor), fotos de pilotos, colores de escudería y resultados
            finalizados desde OpenF1, respetando todos tus overrides manuales.
          </p>

          {syncLog && (
            <div className="p-2.5 rounded-lg bg-black/60 border border-white/10 font-mono-f1 text-[11px] text-zinc-300">
              {syncLog}
            </div>
          )}

          <button
            type="button"
            disabled={syncing}
            onClick={handleOpenF1Sync}
            className="w-full py-3 rounded-xl bg-[#e10600] hover:bg-[#ff190f] disabled:opacity-45 text-white font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Sincronizando OpenF1...' : `Sincronizar OpenF1 (${season.year})`}</span>
          </button>
        </div>

        {/* Private Translations & Google Sheets CSV Migration */}
        <div className="f1-card rounded-2xl p-5 space-y-4">
          <div className="f1-card-header pb-3">
            <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-400" />
              <span>Traducciones Privadas, Migración y Backups</span>
            </h3>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-black/50 border border-white/10 hover:border-amber-400/50 cursor-pointer">
              <div className="flex items-center gap-3">
                <Languages className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-white">Subir translations.json privado</div>
                  <div className="text-zinc-400">
                    Se guarda en Firestore sin exponerse jamás en GitHub.
                  </div>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold text-white shrink-0">
                Elegir JSON
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleTranslationsFile}
                className="hidden"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-black/50 border border-white/10 hover:border-emerald-400/50 cursor-pointer">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-white">Importar histórico CSV de Google Sheets</div>
                  <div className="text-zinc-400">
                    Vuelca tu hoja 2026 dentro de la liga activa ({league?.name || 'ninguna'}).
                  </div>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold text-white shrink-0">
                Importar CSV
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFile}
                disabled={!league}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleExportBackup}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Descargar Backup Completo (JSON)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Override Editor (Adiós a MAZEPIN_OVERRIDES en código R!) */}
      <form onSubmit={handleApplyOverride} className="f1-card rounded-2xl p-5 space-y-4">
        <div className="f1-card-header pb-3">
          <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#e10600]" />
            <span>Comisarios FIA · Overrides de Mazepin, Vuelta Rápida y Sanciones</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
              Gran Premio
            </label>
            <select
              value={ovGp}
              onChange={(e) => {
                setOvGp(e.target.value);
                loadSelectedResultIntoForm(e.target.value, ovSes);
              }}
              className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            >
              {season.calendar.map((g) => (
                <option key={g} value={g} className="bg-zinc-950">
                  {getGpFlag(g)} {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
              Sesión
            </label>
            <select
              value={ovSes}
              onChange={(e) => {
                const next = e.target.value as SessionType;
                setOvSes(next);
                loadSelectedResultIntoForm(ovGp, next);
              }}
              className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            >
              {SESSION_VALUES.map((s) => (
                <option key={s} value={s} className="bg-zinc-950">
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
              Top-5 oficial (5 códigos separados por coma — dejar vacío para mantener OpenF1)
            </label>
            <input
              type="text"
              value={ovTop5}
              onChange={(e) => setOvTop5(e.target.value.toUpperCase())}
              placeholder="NOR, VER, PIA, LEC, RUS"
              className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 font-mono-f1 text-sm text-white outline-none"
            />
          </div>

          {ovSes === 'Carrera' && (
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase text-amber-300 mb-1">
                  🐢 Premio Mazepin (1er abandono)
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={ovMaz}
                  onChange={(e) => setOvMaz(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                  placeholder="STR"
                  className="w-full bg-black/60 border border-amber-500/30 rounded-xl px-3.5 py-2 font-mono-f1 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-fuchsia-300 mb-1">
                  🚀 Vuelta Rápida
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={ovVr}
                  onChange={(e) => setOvVr(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                  placeholder="NOR"
                  className="w-full bg-black/60 border border-fuchsia-500/30 rounded-xl px-3.5 py-2 font-mono-f1 text-sm text-white outline-none"
                />
              </div>
            </>
          )}

          <div className={ovSes === 'Carrera' ? '' : 'md:col-span-3'}>
            <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
              Nota de comisario
            </label>
            <input
              type="text"
              value={ovNote}
              onChange={(e) => setOvNote(e.target.value)}
              placeholder="Ej. Abandono vuelta 1 / Sanción +5s FIA"
              className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            Guardar Override y Recalcular
          </button>
        </div>
      </form>
    </div>
  );
};

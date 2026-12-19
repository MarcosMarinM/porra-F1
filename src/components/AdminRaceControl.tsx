import React, { useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { getAvailableYears, getGpFlag, makeResultKey, SESSION_VALUES } from '../domain/constants';
import type { TranslateFn } from '../domain/i18n';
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
  t: TranslateFn;
  translateSession: (s: SessionType) => string;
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
  t,
  translateSession,
  onSeasonUpdated,
  onSaveOverride,
  onUploadTranslations,
  onImportCsv,
  onChangeYear,
}) => {
  const [syncing, setSyncing] = useState(false);
  const [syncLog, setSyncLog] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const yearsAsc = useMemo(() => [...getAvailableYears([season.year])].reverse(), [season.year]);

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
    setSyncLog(t('admin_sync_connecting'));
    try {
      const updated = await syncSeasonFromOpenF1Browser(
        season.year,
        season.overrides,
        (msg) => setSyncLog(msg)
      );
      await onSeasonUpdated(updated);
      setStatusMsg({
        type: 'ok',
        text: t('admin_sync_ok', {
          year: updated.year,
          gps: updated.calendar.length,
          drivers: updated.drivers.length,
          results: Object.keys(updated.results).length,
        }),
      });
    } catch (err: unknown) {
      setStatusMsg({
        type: 'err',
        text: `OpenF1: ${(err as Error).message}`,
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
        text: t('admin_override_saved', { gp: ovGp, session: translateSession(ovSes) }),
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
        text: t('admin_translations_ok'),
      });
    } catch (err: unknown) {
      setStatusMsg({
        type: 'err',
        text: t('admin_invalid_json', { msg: (err as Error).message }),
      });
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
        text: t('admin_import_ok', {
          rows: res.rowsImported,
          sessions: res.sessionsImported,
          league: league?.name || '',
        }),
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
          className={`px-4 py-3 rounded-md text-sm border ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
              : 'bg-red-500/10 border-red-500/25 text-red-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Operations list */}
      <div className="f1-panel divide-y divide-white/[0.06] px-5">
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">{t('admin_active_season')}</div>
            <div className="text-xs text-zinc-400">{t('admin_active_season_desc')}</div>
          </div>
          <div className="f1-segmented self-start flex-wrap">
            {yearsAsc.map((yr) => (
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
            <div className="text-sm font-semibold text-white">{t('admin_sync_title')}</div>
            <div className="text-xs text-zinc-400">{syncLog || t('admin_sync_desc')}</div>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={handleOpenF1Sync}
            className="px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] disabled:opacity-40 text-white font-semibold text-xs inline-flex items-center gap-1.5 self-start cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? t('admin_syncing') : t('admin_sync_btn', { year: season.year })}</span>
          </button>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">{t('admin_translations_title')}</div>
            <div className="text-xs text-zinc-400">{t('admin_translations_desc')}</div>
          </div>
          <label className="px-3.5 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer self-start">
            {t('admin_upload_json')}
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
            <div className="text-sm font-semibold text-white">{t('admin_import_csv_title')}</div>
            <div className="text-xs text-zinc-400">
              {t('admin_import_csv_desc', {
                year: season.year,
                league: league?.name || t('admin_none_league'),
              })}
            </div>
          </div>
          <label className="px-3.5 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer self-start">
            {t('admin_choose_csv')}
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
            <div className="text-sm font-semibold text-white">{t('admin_backup_title')}</div>
            <div className="text-xs text-zinc-400">{t('admin_backup_desc')}</div>
          </div>
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-3.5 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 self-start cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('admin_download_json')}</span>
          </button>
        </div>
      </div>

      {/* Overrides Form */}
      <form onSubmit={handleApplyOverride} className="f1-panel p-5 space-y-4">
        <div className="pb-3 border-b border-white/[0.07]">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
            {t('admin_overrides_title')}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              {t('gp_label')}
            </label>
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
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              {t('session_label')}
            </label>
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
                  {translateSession(s)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              {t('admin_top5_label')}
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
                  {t('mazepin_prize')}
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
                  {t('fast_lap')}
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
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              {t('admin_note_label')}
            </label>
            <input
              type="text"
              value={ovNote}
              onChange={(e) => setOvNote(e.target.value)}
              placeholder={t('admin_note_placeholder')}
              className="w-full bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-2 text-sm text-white outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs cursor-pointer"
          >
            {t('admin_save_override')}
          </button>
        </div>
      </form>
    </div>
  );
};

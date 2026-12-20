import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  Eye,
  Globe,
  Lock,
  LogOut,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserMinus,
  X,
} from 'lucide-react';
import {
  canLeagueUseSimilarityRule,
  generateInviteCode,
  getEffectiveSimilarityLimit,
  getRecommendedSimilarityConfig,
  MAX_LEAGUES_PER_USER,
  MAX_PLAYERS_FOR_SIMILARITY_RULE,
  SIMILARITY_LEVELS,
} from '../domain/constants';
import type { TranslateFn } from '../domain/i18n';
import type { League, LeagueVisibility, SimilarityLimit, UserProfile } from '../domain/types';
import { PilotCodeBadge } from './DriverBadge';

interface LeaguesPanelProps {
  user: UserProfile | null;
  myLeagues: League[];
  allLeagues: League[];
  activeLeagueId: string | null;
  inspectedLeagueId?: string | null;
  activeYear: number;
  t: TranslateFn;
  onSelectLeague: (leagueId: string) => void;
  onInspectLeague: (leagueId: string) => void;
  onCreateLeague: (input: {
    name: string;
    description: string;
    visibility: LeagueVisibility;
    maxPlayers: number | null;
    parcFerme: boolean;
    similarityRuleEnabled: boolean;
    similarityLimit: SimilarityLimit;
    allowGuestSpectators: boolean;
    seasonYear: number;
  }) => Promise<void>;
  onJoinByCode: (code: string) => Promise<{ name: string; alreadyMember: boolean }>;
  onJoinPublic: (leagueId: string) => Promise<void>;
  onUpdateLeague: (leagueId: string, patch: Partial<League>) => Promise<void>;
  onKickMember: (leagueId: string, uid: string) => Promise<void>;
  onLinkLegacySeat?: (leagueId: string, legacyUid: string, targetUid: string) => Promise<void>;
  onLeaveLeague: (leagueId: string) => Promise<void>;
  onDeleteLeague: (leagueId: string) => Promise<void>;
  onRequestSignIn: () => void;
}

const SimilaritySelector: React.FC<{
  value: SimilarityLimit;
  disabled?: boolean;
  t: TranslateFn;
  onChange: (limit: SimilarityLimit) => void;
}> = ({ value, disabled = false, t, onChange }) => (
  <div className="f1-segmented self-start sm:self-center shrink-0">
    {SIMILARITY_LEVELS.map((lvl) => {
      const selected = value === lvl;
      const lockedOption = disabled && lvl !== 0;
      const label =
        lvl === 0
          ? t('sim_level_off')
          : lvl === 100
            ? t('sim_level_100')
            : lvl === 75
              ? t('sim_level_75')
              : t('sim_level_60');
      return (
        <button
          key={lvl}
          type="button"
          disabled={lockedOption}
          onClick={() => !lockedOption && onChange(lvl)}
          className={`px-2.5 py-1 text-xs font-semibold font-mono-f1 transition-colors ${
            lockedOption ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
          } ${selected ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'}`}
        >
          {label}
        </button>
      );
    })}
  </div>
);

function getSimilarityDetailText(limit: SimilarityLimit, t: TranslateFn): string {
  if (limit === 100) return t('sim_detail_100');
  if (limit === 75) return t('sim_detail_75');
  if (limit === 60) return t('sim_detail_60');
  return t('sim_detail_off');
}

const DeleteLeagueModal: React.FC<{
  league: League;
  t: TranslateFn;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}> = ({ league, t, onCancel, onConfirm }) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const [typedName, setTypedName] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [secondsLeft]);

  const nameMatches = typedName.trim() === league.name.trim();
  const canDelete = acknowledged && nameMatches && secondsLeft === 0 && !deleting;

  const handleConfirm = async () => {
    if (!canDelete) return;
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="f1-panel max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#e10600] shrink-0" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#e10600]">
                {t('delete_modal_kicker')}
              </div>
              <h3 className="text-base font-bold text-white">{t('delete_modal_title')}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="p-1.5 rounded text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="px-3.5 py-3 rounded-md bg-red-500/10 border border-red-500/25 text-xs text-red-100 leading-relaxed">
            {t('delete_modal_warning', {
              name: league.name,
              count: league.memberCount,
              code: league.inviteCode || '—',
            })}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 accent-[#e10600] cursor-pointer"
            />
            <span>{t('delete_modal_check_label')}</span>
          </label>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-300">
              {t('delete_modal_type_label')}
            </label>
            <div className="px-3 py-1.5 rounded bg-[#0b0b0e] border border-white/[0.08] font-mono-f1 text-xs font-bold text-zinc-200 select-all">
              {league.name}
            </div>
            <input
              type="text"
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              placeholder={league.name}
              autoComplete="off"
              className={`w-full bg-[#0b0b0e] border rounded-md px-3 py-2 text-sm text-white outline-none ${
                nameMatches
                  ? 'border-emerald-500/60'
                  : 'border-white/15 focus:border-white/35'
              }`}
            />
            {nameMatches && (
              <div className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                <span>{t('delete_modal_match_ok')}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onCancel}
              disabled={deleting}
              className="px-4 py-2 rounded-md text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
            >
              {t('cancel_btn')}
            </button>
            <button
              type="button"
              disabled={!canDelete}
              onClick={handleConfirm}
              className="px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] disabled:opacity-35 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {deleting
                  ? t('delete_modal_deleting')
                  : secondsLeft > 0
                    ? t('delete_modal_wait_btn', { seconds: secondsLeft })
                    : t('delete_modal_confirm_btn')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LeaguesPanel: React.FC<LeaguesPanelProps> = ({
  user,
  myLeagues,
  allLeagues,
  activeLeagueId,
  inspectedLeagueId = null,
  activeYear,
  t,
  onSelectLeague,
  onInspectLeague,
  onCreateLeague,
  onJoinByCode,
  onJoinPublic,
  onUpdateLeague,
  onKickMember,
  onLinkLegacySeat,
  onLeaveLeague,
  onDeleteLeague,
  onRequestSignIn,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'info' | 'err'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<League | null>(null);
  const [confirmLeaveId, setConfirmLeaveId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  const [dirFilter, setDirFilter] = useState<'all' | 'public' | 'private'>('all');
  const [dirSort, setDirSort] = useState<'popular' | 'recent' | 'alpha'>('popular');
  const [dirSearch, setDirSearch] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<LeagueVisibility>('private');
  const [maxPlayers, setMaxPlayers] = useState<number>(10);
  const [parcFerme, setParcFerme] = useState<boolean>(true);
  const [similarityLimit, setSimilarityLimit] = useState<SimilarityLimit>(75);

  const activeLeague = myLeagues.find((l) => l.id === activeLeagueId) ?? null;
  const isAtLeagueLimit = Boolean(user && myLeagues.length >= MAX_LEAGUES_PER_USER);
  const isActiveAdmin = Boolean(user && activeLeague && activeLeague.adminUid === user.uid);

  useEffect(() => {
    setEditName(activeLeague?.name ?? '');
    setEditDescription(activeLeague?.description ?? '');
  }, [activeLeague?.id, activeLeague?.name, activeLeague?.description]);
  const createCanUseSimilarity = canLeagueUseSimilarityRule({
    visibility,
    maxPlayers: visibility === 'public' ? null : maxPlayers,
  });
  const activeCanUseSimilarity = activeLeague ? canLeagueUseSimilarityRule(activeLeague) : false;
  const activeSimLimit: SimilarityLimit = activeLeague
    ? getEffectiveSimilarityLimit(activeLeague)
    : 0;
  const activeRecommendation = activeLeague
    ? getRecommendedSimilarityConfig({
        visibility: activeLeague.visibility,
        memberCount: activeLeague.memberCount,
        maxPlayers: activeLeague.maxPlayers,
      })
    : null;
  const activeRecommendationText = useMemo(() => {
    if (!activeLeague || !activeRecommendation) return '';
    switch (activeRecommendation.tier) {
      case 'public':
        return t('league_anticopy_public_rec');
      case 'over_cap':
        return t('league_anticopy_limit_desc');
      case 'large_6_10':
        return t('league_anticopy_rec_large', { count: activeLeague.memberCount });
      case 'medium_4_5':
        return t('league_anticopy_rec_medium', { count: activeLeague.memberCount });
      default:
        return t('league_anticopy_rec_small', { count: activeLeague.memberCount });
    }
  }, [activeLeague, activeRecommendation, t]);

  const filteredDirectory = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    const filtered = allLeagues.filter((l) => {
      if (dirFilter !== 'all' && l.visibility !== dirFilter) return false;
      if (q && !l.name.toLowerCase().includes(q) && !l.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (dirSort === 'alpha') {
        return a.name.localeCompare(b.name);
      }
      if (dirSort === 'recent') {
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      }
      // 'popular' (default): most players -> public first on ties -> most recently active -> A-Z
      if (b.memberCount !== a.memberCount) return b.memberCount - a.memberCount;
      if (a.visibility !== b.visibility) return a.visibility === 'public' ? -1 : 1;
      const upd = (b.updatedAt || '').localeCompare(a.updatedAt || '');
      if (upd !== 0) return upd;
      return a.name.localeCompare(b.name);
    });
  }, [allLeagues, dirFilter, dirSort, dirSearch]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestSignIn();
      return;
    }
    if (name.trim().length < 2) {
      setFeedback({ type: 'err', text: t('league_name_min_err') });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const finalMax = visibility === 'public' ? null : Math.max(2, Math.min(50, maxPlayers));
      const allowSim = canLeagueUseSimilarityRule({ visibility, maxPlayers: finalMax });
      const finalLimit: SimilarityLimit = allowSim ? similarityLimit : 0;
      await onCreateLeague({
        name,
        description,
        visibility,
        maxPlayers: finalMax,
        parcFerme,
        similarityRuleEnabled: finalLimit > 0,
        similarityLimit: finalLimit,
        allowGuestSpectators: true,
        seasonYear: activeYear,
      });
      setName('');
      setDescription('');
      setShowCreate(false);
      setFeedback({ type: 'ok', text: t('league_created_ok') });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handleJoinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestSignIn();
      return;
    }
    if (!inviteInput.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const result = await onJoinByCode(inviteInput.trim());
      setInviteInput('');
      if (result.alreadyMember) {
        setFeedback({
          type: 'info',
          text: t('league_already_member', { name: result.name }),
        });
      } else {
        setFeedback({
          type: 'ok',
          text: result.name
            ? t('league_joined_named_ok', { name: result.name })
            : t('league_joined_ok'),
        });
      }
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const copyInviteLink = async (league: League) => {
    const url = `${window.location.origin}/?join=${league.inviteCode}`;
    const text = t('league_invite_share_text', {
      name: league.name,
      code: league.inviteCode,
      url,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(league.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8">
      {deleteTarget && (
        <DeleteLeagueModal
          league={deleteTarget}
          t={t}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const deletedName = deleteTarget.name;
            try {
              await onDeleteLeague(deleteTarget.id);
              setDeleteTarget(null);
              setFeedback({ type: 'ok', text: t('league_deleted_ok', { name: deletedName }) });
            } catch (err: unknown) {
              setDeleteTarget(null);
              setFeedback({ type: 'err', text: (err as Error).message });
            }
          }}
        />
      )}

      {/* Compact Header + Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">{t('tab_leagues')}</h2>
          <p className="text-sm text-zinc-400 mt-0.5">{t('leagues_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleJoinCode} className="flex items-center">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
              placeholder={t('league_code_placeholder')}
              maxLength={10}
              className="w-40 bg-[#121217] border border-white/10 focus:border-white/30 rounded-l-md px-3 py-2 font-mono-f1 uppercase tracking-wider text-xs text-white outline-none"
            />
            <button
              type="submit"
              disabled={busy || !inviteInput.trim()}
              className="px-3.5 py-2 rounded-r-md bg-white/10 hover:bg-white/15 border border-l-0 border-white/10 text-xs font-semibold text-white disabled:opacity-35 cursor-pointer"
            >
              {t('join_btn')}
            </button>
          </form>

          <button
            type="button"
            disabled={!showCreate && isAtLeagueLimit}
            onClick={() => (user ? setShowCreate((v) => !v) : onRequestSignIn())}
            title={isAtLeagueLimit ? t('league_limit_reached_hint', { max: MAX_LEAGUES_PER_USER }) : undefined}
            className="px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] disabled:opacity-35 disabled:cursor-not-allowed text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? t('cancel_btn') : t('new_league_btn')}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-md text-sm border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
              : feedback.type === 'info'
                ? 'bg-white/[0.04] border-white/15 text-zinc-200'
                : 'bg-red-500/10 border-red-500/25 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Clean Editorial Create League Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="f1-panel p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.07]">
            <div>
              <h3 className="text-base font-bold text-white">{t('create_league_title')}</h3>
              <p className="text-xs text-zinc-400">{t('season_year', { year: activeYear })}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {t('league_name_label')}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                placeholder={t('league_name_placeholder', { year: activeYear })}
                className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md px-3 py-2 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {t('league_desc_label')}{' '}
                <span className="text-zinc-500 font-normal">{t('optional_label')}</span>
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={140}
                placeholder={t('league_desc_placeholder')}
                className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {/* Access Type & Capacity */}
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-white">{t('league_access_type')}</div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  {visibility === 'private'
                    ? t('league_access_private_desc')
                    : t('league_access_public_desc')}
                </div>
              </div>
              <div className="flex items-center gap-3 self-start sm:self-center">
                <div className="f1-segmented">
                  <button
                    type="button"
                    onClick={() => {
                      setVisibility('private');
                      if (maxPlayers <= MAX_PLAYERS_FOR_SIMILARITY_RULE && similarityLimit === 0) {
                        setSimilarityLimit(75);
                      } else if (maxPlayers > MAX_PLAYERS_FOR_SIMILARITY_RULE) {
                        setSimilarityLimit(0);
                      }
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      visibility === 'private'
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t('visibility_private')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVisibility('public');
                      setSimilarityLimit(0);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      visibility === 'public'
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t('visibility_public')}
                  </button>
                </div>

                {visibility === 'private' ? (
                  <div className="inline-flex items-center border border-white/12 rounded-md bg-[#0b0b0e]">
                    <button
                      type="button"
                      onClick={() => setMaxPlayers((n) => Math.max(2, n - 1))}
                      className="px-2 py-1.5 text-zinc-400 hover:text-white cursor-pointer"
                      aria-label={t('decrease_seats')}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2.5 text-xs font-mono-f1 font-bold text-white">
                      {t('seats_count', { count: maxPlayers })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMaxPlayers((n) => {
                          const next = Math.min(50, n + 1);
                          if (next > MAX_PLAYERS_FOR_SIMILARITY_RULE) {
                            setSimilarityLimit(0);
                          }
                          return next;
                        })
                      }
                      className="px-2 py-1.5 text-zinc-400 hover:text-white cursor-pointer"
                      aria-label={t('increase_seats')}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-mono-f1 text-zinc-400 px-2">
                    {t('seats_infinite')}
                  </span>
                )}
              </div>
            </div>

            {/* Pre-session visibility */}
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-white">
                  {t('league_presession_title')}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  {parcFerme
                    ? t('league_presession_pf_desc')
                    : t('league_presession_open_desc')}
                </div>
              </div>
              <div className="f1-segmented self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => setParcFerme(true)}
                  className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    parcFerme ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('parc_ferme_badge')}
                </button>
                <button
                  type="button"
                  onClick={() => setParcFerme(false)}
                  className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    !parcFerme ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('open_bets_badge')}
                </button>
              </div>
            </div>

            {/* Discrete anti-copying similarity selector */}
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-white">{t('league_anticopy_title')}</div>
                <div className="text-xs text-zinc-300">
                  {getSimilarityDetailText(createCanUseSimilarity ? similarityLimit : 0, t)}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {visibility === 'public'
                    ? t('league_anticopy_public_rec')
                    : createCanUseSimilarity
                      ? t('league_anticopy_create_rec')
                      : t('league_anticopy_limit_desc')}
                </div>
              </div>
              <SimilaritySelector
                value={createCanUseSimilarity ? similarityLimit : 0}
                disabled={!createCanUseSimilarity}
                t={t}
                onChange={setSimilarityLimit}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-md text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
            >
              {t('cancel_btn')}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs cursor-pointer"
            >
              {busy ? t('creating_btn') : t('create_league_btn')}
            </button>
          </div>
        </form>
      )}

      {/* My Leagues (signed-in users) OR compact sign-in prompt (guests) */}
      {user ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
              {t('my_leagues_title')} ({myLeagues.length}/{MAX_LEAGUES_PER_USER})
            </h3>
            {isAtLeagueLimit && (
              <span className="text-[11px] text-zinc-400">
                {t('league_limit_reached_hint', { max: MAX_LEAGUES_PER_USER })}
              </span>
            )}
          </div>

          {myLeagues.length === 0 ? (
            <div className="f1-panel py-10 px-6 text-center text-sm text-zinc-500">
              {t('no_leagues_yet')}
            </div>
          ) : (
            <div className="f1-panel divide-y divide-white/[0.06] overflow-hidden">
              {myLeagues.map((league) => {
                const selected = league.id === activeLeagueId && !inspectedLeagueId;
                const isAdmin = user.uid === league.adminUid;
                return (
                  <div
                    key={league.id}
                    onClick={() => onSelectLeague(league.id)}
                    className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer ${
                      selected ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-bold text-white text-sm">{league.name}</span>
                        {selected && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#e10600]">
                            {t('active_badge')}
                          </span>
                        )}
                        {isAdmin && (
                          <span className="text-[11px] text-zinc-400 inline-flex items-center gap-1">
                            <Crown className="w-3 h-3 text-amber-400" /> {t('admin_badge')}
                          </span>
                        )}
                      </div>
                      {league.description && (
                        <p className="text-xs text-zinc-400 mt-0.5 truncate max-w-xl">
                          {league.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1">
                          {league.visibility === 'public' ? (
                            <Globe className="w-3 h-3" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                          {league.visibility === 'public'
                            ? t('visibility_public')
                            : t('visibility_private')}
                        </span>
                        <span className="font-mono-f1">
                          {league.memberCount}/{league.maxPlayers ?? '∞'} {t('pilots_count_suffix')}
                        </span>
                        <span>
                          {league.parcFerme ? t('parc_ferme_badge') : t('open_bets_badge')}
                        </span>
                        {(() => {
                          const lvl = getEffectiveSimilarityLimit(league);
                          if (lvl === 0) return null;
                          return (
                            <span>
                              {lvl === 100
                                ? t('anticopy_clone_short')
                                : t('anticopy_pct_short', { limit: lvl })}
                            </span>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                      {league.inviteCode && (
                        <>
                          <span className="font-mono-f1 text-xs text-zinc-400">
                            {league.inviteCode}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyInviteLink(league);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/10 hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer"
                          >
                            {copiedId === league.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>{t('copied_btn')}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{t('invite_btn')}</span>
                              </>
                            )}
                          </button>
                        </>
                      )}
                      {!isAdmin && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (confirmLeaveId !== league.id) {
                              setConfirmLeaveId(league.id);
                              return;
                            }
                            setBusy(true);
                            setFeedback(null);
                            try {
                              await onLeaveLeague(league.id);
                              setConfirmLeaveId(null);
                              setFeedback({
                                type: 'info',
                                text: t('league_left_ok', { name: league.name }),
                              });
                            } catch (err: unknown) {
                              setFeedback({ type: 'err', text: (err as Error).message });
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                            confirmLeaveId === league.id
                              ? 'border-red-500/40 bg-red-500/15 text-red-200'
                              : 'border-white/10 hover:border-red-500/35 text-zinc-400 hover:text-red-300'
                          }`}
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>
                            {confirmLeaveId === league.id
                              ? t('leave_league_confirm_btn')
                              : t('leave_league_btn')}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="f1-panel px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-zinc-400 leading-relaxed">{t('guest_leagues_notice')}</p>
          <button
            type="button"
            onClick={onRequestSignIn}
            className="shrink-0 px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs self-start sm:self-center cursor-pointer"
          >
            {t('sign_in_btn')}
          </button>
        </div>
      )}

      {/* Per-League Admin Settings */}
      {isActiveAdmin && activeLeague && (
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
            {t('league_admin_section', { name: activeLeague.name })}
          </h3>

          <div className="f1-panel divide-y divide-white/[0.06] px-5">
            {/* Editable Name & Description */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const trimmedName = editName.trim();
                const trimmedDesc = editDescription.trim();
                if (trimmedName.length < 2) {
                  setFeedback({ type: 'err', text: t('league_name_min_err') });
                  return;
                }
                setSavingDetails(true);
                setFeedback(null);
                try {
                  await onUpdateLeague(activeLeague.id, {
                    name: trimmedName,
                    description: trimmedDesc,
                  });
                  setFeedback({ type: 'ok', text: t('league_details_saved_ok') });
                } catch (err: unknown) {
                  setFeedback({ type: 'err', text: (err as Error).message });
                } finally {
                  setSavingDetails(false);
                }
              }}
              className="py-4 space-y-3"
            >
              <div className="text-sm font-semibold text-white">{t('league_details_title')}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    {t('league_name_label')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md px-3 py-1.5 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    {t('league_desc_label')}{' '}
                    <span className="text-zinc-500">{t('optional_label')}</span>
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder={t('league_desc_placeholder')}
                    className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md px-3 py-1.5 text-sm text-white outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={
                    savingDetails ||
                    editName.trim().length < 2 ||
                    (editName.trim() === activeLeague.name.trim() &&
                      editDescription.trim() === (activeLeague.description || '').trim())
                  }
                  className="px-3.5 py-1.5 rounded-md bg-white hover:bg-zinc-200 disabled:opacity-35 text-black font-semibold text-xs cursor-pointer"
                >
                  {savingDetails ? t('profile_saving') : t('profile_save_changes')}
                </button>
              </div>
            </form>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">
                  {t('league_presession_short')}
                </div>
                <div className="text-xs text-zinc-400">
                  {t('league_presession_switch_desc')}
                </div>
              </div>
              <div className="f1-segmented self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => onUpdateLeague(activeLeague.id, { parcFerme: true })}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                    activeLeague.parcFerme ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('parc_ferme_badge')}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateLeague(activeLeague.id, { parcFerme: false })}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                    !activeLeague.parcFerme
                      ? 'bg-white text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('open_bets_badge')}
                </button>
              </div>
            </div>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-white">{t('league_anticopy_title')}</div>
                <div className="text-xs text-zinc-300">
                  {getSimilarityDetailText(activeSimLimit, t)}
                </div>
                <div className="text-[11px] text-zinc-400">{activeRecommendationText}</div>
              </div>
              <SimilaritySelector
                value={activeSimLimit}
                disabled={!activeCanUseSimilarity}
                t={t}
                onChange={(lvl) =>
                  activeCanUseSimilarity &&
                  onUpdateLeague(activeLeague.id, {
                    similarityLimit: lvl,
                    similarityRuleEnabled: lvl > 0,
                  })
                }
              />
            </div>

            {activeLeague.visibility === 'private' && (
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">{t('league_max_seats')}</div>
                  <div className="text-xs text-zinc-400">
                    {t('league_seats_occupied', {
                      count: activeLeague.memberCount,
                      max: activeLeague.maxPlayers ?? '∞',
                    })}
                  </div>
                </div>
                <div className="inline-flex items-center border border-white/12 rounded-md bg-[#0b0b0e] self-start sm:self-center">
                  <button
                    type="button"
                    disabled={(activeLeague.maxPlayers ?? 10) <= Math.max(2, activeLeague.memberCount)}
                    onClick={() =>
                      onUpdateLeague(activeLeague.id, {
                        maxPlayers: Math.max(
                          Math.max(2, activeLeague.memberCount),
                          (activeLeague.maxPlayers ?? 10) - 1
                        ),
                      })
                    }
                    className="px-2.5 py-1.5 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    aria-label={t('decrease_seats')}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-xs font-mono-f1 font-bold text-white">
                    {activeLeague.maxPlayers ?? 10}
                  </span>
                  <button
                    type="button"
                    disabled={(activeLeague.maxPlayers ?? 10) >= 50}
                    onClick={() => {
                      const nextMax = Math.min(50, (activeLeague.maxPlayers ?? 10) + 1);
                      onUpdateLeague(activeLeague.id, {
                        maxPlayers: nextMax,
                        ...(nextMax > MAX_PLAYERS_FOR_SIMILARITY_RULE
                          ? { similarityRuleEnabled: false, similarityLimit: 0 }
                          : {}),
                      });
                    }}
                    className="px-2.5 py-1.5 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    aria-label={t('increase_seats')}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="py-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">{t('league_invite_code')}</div>
                <div className="text-xs text-zinc-400 font-mono-f1 mt-0.5">
                  {activeLeague.inviteCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateLeague(activeLeague.id, { inviteCode: generateInviteCode() })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('regenerate_btn')}</span>
              </button>
            </div>

            {/* Members */}
            <div className="py-4 space-y-3">
              <div className="text-xs font-semibold text-zinc-400">
                {t('league_members_title', { count: activeLeague.memberCount })}
              </div>
              <div className="divide-y divide-white/[0.05] border border-white/[0.06] rounded-md">
                {[...Object.values(activeLeague.members)]
                  .sort((a, b) => {
                    if (a.uid === activeLeague.adminUid) return -1;
                    if (b.uid === activeLeague.adminUid) return 1;
                    const byCode = a.pilotCode.localeCompare(b.pilotCode);
                    return byCode !== 0 ? byCode : a.uid.localeCompare(b.uid);
                  })
                  .map((m) => {
                    const isLegacySeat = Boolean(m.isLegacy || m.uid.startsWith('legacy_'));
                    const realMembers = [...Object.values(activeLeague.members)]
                      .filter((x) => !x.isLegacy && !x.uid.startsWith('legacy_'))
                      .sort((a, b) => a.pilotCode.localeCompare(b.pilotCode));
                  return (
                    <div
                      key={m.uid}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PilotCodeBadge
                          code={m.pilotCode}
                          accentColor={m.accentColor}
                          photoURL={m.photoURL}
                          size="sm"
                        />
                        <span className="text-xs text-zinc-300 truncate">{m.displayName}</span>
                        {isLegacySeat && (
                          <span className="text-[11px] text-zinc-500">
                            {t('legacy_pending_login')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isLegacySeat && onLinkLegacySeat && realMembers.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                onLinkLegacySeat(activeLeague.id, m.uid, e.target.value);
                              }
                            }}
                            className="bg-[#0b0b0e] border border-white/12 rounded px-2 py-1 text-[11px] text-zinc-300 outline-none"
                          >
                            <option value="">{t('link_manually')}</option>
                            {realMembers.map((rm) => (
                              <option key={rm.uid} value={rm.uid}>
                                {rm.pilotCode} ({rm.displayName})
                              </option>
                            ))}
                          </select>
                        )}
                        {m.uid !== activeLeague.adminUid ? (
                          <button
                            type="button"
                            onClick={() => onKickMember(activeLeague.id, m.uid)}
                            className="p-1.5 rounded text-zinc-500 hover:text-red-400 cursor-pointer"
                            title={t('kick_member_title')}
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-zinc-500">{t('creator_badge')}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="py-3.5 flex justify-end">
              <button
                type="button"
                onClick={() => setDeleteTarget(activeLeague)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('delete_league_btn')}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Unified Leagues Directory (Public & Private — all standings viewable read-only) */}
      <section className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
            {t('leagues_directory_title', { count: filteredDirectory.length })}
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="f1-segmented">
              {(
                [
                  { id: 'all', label: t('leagues_filter_all') },
                  { id: 'public', label: t('leagues_filter_public') },
                  { id: 'private', label: t('leagues_filter_private') },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDirFilter(f.id)}
                  className={`px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    dirFilter === f.id ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <select
              value={dirSort}
              onChange={(e) => setDirSort(e.target.value as 'popular' | 'recent' | 'alpha')}
              className="bg-[#121217] border border-white/12 rounded-md px-2.5 py-1 text-xs font-medium text-zinc-200 outline-none cursor-pointer"
            >
              <option value="popular" className="bg-[#121217]">
                {t('leagues_sort_popular')}
              </option>
              <option value="recent" className="bg-[#121217]">
                {t('leagues_sort_recent')}
              </option>
              <option value="alpha" className="bg-[#121217]">
                {t('leagues_sort_alpha')}
              </option>
            </select>

            {allLeagues.length > 3 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder={t('leagues_search_placeholder')}
                  className="w-40 bg-[#121217] border border-white/12 focus:border-white/30 rounded-md pl-7 pr-2.5 py-1 text-xs text-white outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {filteredDirectory.length === 0 ? (
          <div className="f1-panel py-10 px-6 text-center text-sm text-zinc-500">
            {allLeagues.length === 0 ? t('no_public_leagues') : t('no_matching_leagues')}
          </div>
        ) : (
          <div className="f1-panel divide-y divide-white/[0.06] overflow-hidden">
            {filteredDirectory.map((league) => {
              const joined = Boolean(user && league.memberIds.includes(user.uid));
              const isPublic = league.visibility === 'public';
              const isInspectedNow = !joined && inspectedLeagueId === league.id;
              const isActiveMine = joined && activeLeagueId === league.id && !inspectedLeagueId;
              return (
                <div
                  key={league.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-white text-sm">{league.name}</span>
                      {isInspectedNow && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          {t('header_consulting_badge')}
                        </span>
                      )}
                      {joined && (
                        <span className="text-[11px] font-semibold text-emerald-400">
                          {t('in_my_leagues_badge')}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                        {isPublic ? (
                          <Globe className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        {isPublic ? t('visibility_public') : t('visibility_private')}
                      </span>
                      <span className="font-mono-f1 text-xs text-zinc-400">
                        {league.memberCount} / {league.maxPlayers ?? '∞'}
                      </span>
                    </div>
                    {league.description && (
                      <p className="text-xs text-zinc-400 mt-0.5">{league.description}</p>
                    )}
                    <div className="flex gap-3 mt-1 text-xs text-zinc-500">
                      <span>
                        {league.parcFerme ? t('parc_ferme_badge') : t('open_bets_badge')}
                      </span>
                      <span>{t('season_year', { year: league.seasonYear })}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {joined ? (
                      isActiveMine ? (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#e10600] px-2">
                          {t('active_badge')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onInspectLeague(league.id)}
                          className="px-3 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-200 hover:text-white cursor-pointer"
                        >
                          {t('activate_btn')}
                        </button>
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onInspectLeague(league.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/10 hover:border-white/25 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('inspect_btn')}</span>
                        </button>
                        {isPublic ? (
                          <button
                            type="button"
                            disabled={busy || isAtLeagueLimit}
                            title={
                              isAtLeagueLimit
                                ? t('league_limit_reached_hint', { max: MAX_LEAGUES_PER_USER })
                                : undefined
                            }
                            onClick={async () => {
                              if (!user) {
                                onRequestSignIn();
                                return;
                              }
                              setBusy(true);
                              try {
                                await onJoinPublic(league.id);
                                setFeedback({
                                  type: 'ok',
                                  text: t('league_joined_named_ok', { name: league.name }),
                                });
                              } catch (err: unknown) {
                                setFeedback({ type: 'err', text: (err as Error).message });
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="px-3.5 py-1.5 rounded-md bg-white hover:bg-zinc-200 disabled:opacity-35 disabled:cursor-not-allowed text-black font-semibold text-xs cursor-pointer"
                          >
                            {t('join_btn')}
                          </button>
                        ) : (
                          <span className="text-[11px] text-zinc-500 px-1.5">
                            {t('invite_only_badge')}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

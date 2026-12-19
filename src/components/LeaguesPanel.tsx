import React, { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  Unlock,
  UserMinus,
  Users,
} from 'lucide-react';
import { generateInviteCode } from '../domain/constants';
import type { League, LeagueVisibility, UserProfile } from '../domain/types';
import { PilotCodeBadge } from './DriverBadge';

interface LeaguesPanelProps {
  user: UserProfile | null;
  myLeagues: League[];
  publicLeagues: League[];
  activeLeagueId: string | null;
  activeYear: number;
  onSelectLeague: (leagueId: string) => void;
  onCreateLeague: (input: {
    name: string;
    description: string;
    visibility: LeagueVisibility;
    maxPlayers: number | null;
    parcFerme: boolean;
    similarityRuleEnabled: boolean;
    allowGuestSpectators: boolean;
    seasonYear: number;
  }) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
  onJoinPublic: (leagueId: string) => Promise<void>;
  onUpdateLeague: (leagueId: string, patch: Partial<League>) => Promise<void>;
  onKickMember: (leagueId: string, uid: string) => Promise<void>;
  onDeleteLeague: (leagueId: string) => Promise<void>;
  onRequestSignIn: () => void;
}

export const LeaguesPanel: React.FC<LeaguesPanelProps> = ({
  user,
  myLeagues,
  publicLeagues,
  activeLeagueId,
  activeYear,
  onSelectLeague,
  onCreateLeague,
  onJoinByCode,
  onJoinPublic,
  onUpdateLeague,
  onKickMember,
  onDeleteLeague,
  onRequestSignIn,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<LeagueVisibility>('private');
  const [maxPlayers, setMaxPlayers] = useState<number>(10);
  const [parcFerme, setParcFerme] = useState<boolean>(true);
  const [similarityRuleEnabled, setSimilarityRuleEnabled] = useState<boolean>(true);
  const [allowGuestSpectators, setAllowGuestSpectators] = useState<boolean>(true);

  const activeLeague =
    myLeagues.find((l) => l.id === activeLeagueId) ??
    publicLeagues.find((l) => l.id === activeLeagueId) ??
    null;
  const isActiveAdmin = Boolean(user && activeLeague && activeLeague.adminUid === user.uid);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestSignIn();
      return;
    }
    if (name.trim().length < 2) {
      setFeedback({ type: 'err', text: 'El nombre de la liga debe tener al menos 2 caracteres.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onCreateLeague({
        name,
        description,
        visibility,
        maxPlayers: visibility === 'public' ? null : Math.max(2, Math.min(50, maxPlayers)),
        parcFerme,
        similarityRuleEnabled,
        allowGuestSpectators: visibility === 'public' ? true : allowGuestSpectators,
        seasonYear: activeYear,
      });
      setName('');
      setDescription('');
      setShowCreate(false);
      setFeedback({ type: 'ok', text: '¡Liga creada! Ya eres su Director de Carrera.' });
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
      await onJoinByCode(inviteInput.trim());
      setInviteInput('');
      setFeedback({ type: 'ok', text: '¡Te has unido a la liga!' });
    } catch (err: unknown) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const copyInviteLink = async (league: League) => {
    const url = `${window.location.origin}/?join=${league.inviteCode}`;
    const text = `🏁 Únete a mi porra de F1 "${league.name}"\nCódigo: ${league.inviteCode}\nEnlace: ${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(league.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-sm font-semibold border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-red-500/15 border-red-500/40 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Top Actions Bar: Create League + Join by Code */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="f1-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#e10600] text-xs font-extrabold uppercase tracking-[0.2em]">
              <Crown className="w-4 h-4" />
              <span>Competición Multiliga</span>
            </div>
            <h2 className="text-xl font-black text-white mt-1">Crea tu propia liga de F1</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Elige si es <strong className="text-zinc-200">privada</strong> (hasta 10 pilotos por
              defecto, con código de invitación) o <strong className="text-zinc-200">pública</strong>{' '}
              (acceso infinito). Como creador, decides si usar{' '}
              <strong className="text-zinc-200">Parque Cerrado</strong> o{' '}
              <strong className="text-zinc-200">Porras Abiertas</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (user ? setShowCreate((v) => !v) : onRequestSignIn())}
            className="w-full sm:w-auto self-start px-5 py-2.5 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-bold text-sm flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Ocultar formulario' : 'Crear nueva liga'}</span>
          </button>
        </div>

        <form onSubmit={handleJoinCode} className="f1-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-extrabold uppercase tracking-[0.2em]">
              <KeyRound className="w-4 h-4" />
              <span>Acceso Privado</span>
            </div>
            <h3 className="text-xl font-black text-white mt-1">Unirse con código de invitación</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Introduce el código de 6 caracteres de una liga privada (ej. <span className="font-mono-f1 text-zinc-200">SUR-26F</span>).
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
              placeholder="SUR-26F"
              maxLength={10}
              className="flex-1 bg-black/60 border border-white/15 focus:border-[#e10600] rounded-xl px-4 py-2.5 font-mono-f1 uppercase tracking-widest text-sm text-white outline-none"
            />
            <button
              type="submit"
              disabled={busy || !inviteInput.trim()}
              className="px-5 py-2.5 rounded-xl bg-zinc-100 hover:bg-white text-black font-black text-sm disabled:opacity-40 cursor-pointer"
            >
              Unirme
            </button>
          </div>
        </form>
      </div>

      {/* Create League Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="f1-card rounded-2xl p-6 border border-[#e10600]/40 space-y-5">
          <div className="f1-card-header pb-3">
            <h3 className="text-lg font-black uppercase tracking-wider text-white">
              Configuración de la nueva liga ({activeYear})
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Nombre de la liga *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                placeholder="Ej. Porra Paddock 2026"
                className="w-full bg-black/60 border border-white/15 focus:border-[#e10600] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Descripción corta
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={140}
                placeholder="Ej. Colegas de F1 · El último paga las cañas"
                className="w-full bg-black/60 border border-white/15 focus:border-[#e10600] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          {/* Visibility & Capacity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                Tipo de acceso
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVisibility('private');
                    setSimilarityRuleEnabled(true);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    visibility === 'private'
                      ? 'bg-[#e10600]/15 border-[#e10600] text-white'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Lock className="w-4 h-4 text-[#e10600]" />
                    <span>Privada</span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    Con código · Límite de plazas
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisibility('public');
                    setSimilarityRuleEnabled(false);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    visibility === 'public'
                      ? 'bg-emerald-500/15 border-emerald-400 text-white'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Globe className="w-4 h-4 text-emerald-400" />
                    <span>Pública</span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    Abierta al mundo · Acceso infinito
                  </div>
                </button>
              </div>
            </div>

            {visibility === 'private' ? (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                  Máximo de jugadores: <span className="text-[#e10600] font-mono-f1 text-sm">{maxPlayers}</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={30}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="w-full accent-[#e10600]"
                />
                <div className="flex justify-between text-[11px] text-zinc-500 font-mono-f1">
                  <span>2</span>
                  <span>10 (recomendado)</span>
                  <span>30</span>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
                <Globe className="w-6 h-6 text-emerald-400 shrink-0" />
                <div className="text-xs text-emerald-100">
                  <strong>Acceso infinito activado:</strong> cualquier jugador del mundo con cuenta
                  de Google podrá encontrar esta liga en el directorio público y unirse con 1 clic.
                </div>
              </div>
            )}
          </div>

          {/* Parc Fermé vs Open Bets */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                Visibilidad antes de la sesión (date_start)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setParcFerme(true)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    parcFerme
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <EyeOff className="w-4 h-4 text-amber-400" />
                    <span>Parque Cerrado</span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    Porras ocultas hasta el inicio de sesión
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setParcFerme(false)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    !parcFerme
                      ? 'bg-sky-500/15 border-sky-400 text-white'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Eye className="w-4 h-4 text-sky-400" />
                    <span>Porras Abiertas</span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    Visibles al instante en el historial
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-3 p-3 rounded-xl bg-black/40 border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={similarityRuleEnabled}
                  onChange={(e) => setSimilarityRuleEnabled(e.target.checked)}
                  className="mt-1 accent-[#e10600]"
                />
                <div className="text-xs">
                  <div className="font-bold text-zinc-200">Regla Anti-Copia del 75 %</div>
                  <div className="text-zinc-400">
                    Bloquea pronósticos con ≥75 % de coincidencias con otro piloto de la liga
                    (ideal en ligas privadas).
                  </div>
                </div>
              </label>
              {visibility === 'private' && (
                <label className="flex items-start gap-3 p-3 rounded-xl bg-black/40 border border-white/10 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowGuestSpectators}
                    onChange={(e) => setAllowGuestSpectators(e.target.checked)}
                    className="mt-1 accent-[#e10600]"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-zinc-200">Permitir espectadores invitados</div>
                    <div className="text-zinc-400">
                      Quien tenga el enlace puede ver la clasificación en modo solo lectura.
                    </div>
                  </div>
                </label>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-white/15 text-zinc-300 hover:text-white text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-black text-sm uppercase tracking-wider cursor-pointer"
            >
              {busy ? 'Creando...' : 'Crear liga'}
            </button>
          </div>
        </form>
      )}

      {/* My Leagues */}
      <div className="f1-card rounded-2xl p-5">
        <div className="f1-card-header pb-3 mb-4 flex items-center justify-between">
          <h3 className="text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#e10600]" />
            <span>{user ? 'Mis Ligas' : 'Ligas visibles'}</span>
          </h3>
          <span className="text-xs font-mono-f1 text-zinc-400">{myLeagues.length}</span>
        </div>

        {myLeagues.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6 text-center">
            Todavía no perteneces a ninguna liga. Crea una o únete a una liga pública abajo.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {myLeagues.map((league) => {
              const selected = league.id === activeLeagueId;
              const isAdmin = user?.uid === league.adminUid;
              return (
                <div
                  key={league.id}
                  onClick={() => onSelectLeague(league.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#e10600]/12 border-[#e10600] shadow-[0_0_24px_-8px_rgba(225,6,0,0.45)]'
                      : 'bg-black/40 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-white text-base">{league.name}</span>
                        {isAdmin && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            Admin
                          </span>
                        )}
                      </div>
                      {league.description && (
                        <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{league.description}</p>
                      )}
                    </div>
                    {selected && (
                      <span className="px-2 py-0.5 rounded-full bg-[#e10600] text-[10px] font-black uppercase text-white shrink-0">
                        Activa
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 text-zinc-300">
                      {league.visibility === 'public' ? (
                        <Globe className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Lock className="w-3 h-3 text-[#e10600]" />
                      )}
                      {league.visibility === 'public' ? 'Pública' : 'Privada'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 text-zinc-300 font-mono-f1">
                      <Users className="w-3 h-3" />
                      {league.memberCount}/{league.maxPlayers ?? '∞'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded ${
                        league.parcFerme
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {league.parcFerme ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {league.parcFerme ? 'Parque Cerrado' : 'Porras Abiertas'}
                    </span>
                    {league.similarityRuleEnabled && (
                      <span className="px-2 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-300">
                        Anti-copia 75 %
                      </span>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400 font-mono-f1">
                      Código: <strong className="text-zinc-200">{league.inviteCode}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyInviteLink(league);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer"
                    >
                      {copiedId === league.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Invitar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Per-League Admin Settings (only for creator of active league) */}
      {isActiveAdmin && activeLeague && (
        <div className="f1-card rounded-2xl p-5 border border-amber-500/30 space-y-5">
          <div className="f1-card-header pb-3 flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-amber-400" />
              <span>Administración de Liga · {activeLeague.name}</span>
            </h3>
            <span className="text-[11px] text-amber-300 font-semibold">
              Solo visible para el creador de la liga
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Toggle Parc Fermé */}
            <button
              type="button"
              onClick={() => onUpdateLeague(activeLeague.id, { parcFerme: !activeLeague.parcFerme })}
              className="p-3.5 rounded-xl bg-black/50 border border-white/10 hover:border-amber-400/60 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Visibilidad pre-sesión
                </span>
                {activeLeague.parcFerme ? (
                  <Lock className="w-4 h-4 text-amber-400" />
                ) : (
                  <Unlock className="w-4 h-4 text-sky-400" />
                )}
              </div>
              <div className="text-sm font-black text-white mt-1">
                {activeLeague.parcFerme ? 'Parque Cerrado' : 'Porras Abiertas'}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Pulsa para cambiar al instante
              </div>
            </button>

            {/* Toggle 75% Similarity Rule */}
            <button
              type="button"
              onClick={() =>
                onUpdateLeague(activeLeague.id, {
                  similarityRuleEnabled: !activeLeague.similarityRuleEnabled,
                })
              }
              className="p-3.5 rounded-xl bg-black/50 border border-white/10 hover:border-fuchsia-400/60 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Regla Anti-Copia
                </span>
                <span
                  className={`text-xs font-mono-f1 font-bold ${
                    activeLeague.similarityRuleEnabled ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  {activeLeague.similarityRuleEnabled ? 'ON' : 'OFF'}
                </span>
              </div>
              <div className="text-sm font-black text-white mt-1">
                {activeLeague.similarityRuleEnabled ? 'Bloqueo ≥75 % activo' : 'Sin límite de similitud'}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">Pulsa para activar/desactivar</div>
            </button>

            {/* Regenerate Invite Code */}
            <button
              type="button"
              onClick={() => onUpdateLeague(activeLeague.id, { inviteCode: generateInviteCode() })}
              className="p-3.5 rounded-xl bg-black/50 border border-white/10 hover:border-white/30 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Código de invitación
                </span>
                <RefreshCw className="w-4 h-4 text-zinc-400" />
              </div>
              <div className="text-sm font-mono-f1 font-black text-white mt-1">
                {activeLeague.inviteCode}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">Pulsa para regenerar código</div>
            </button>
          </div>

          {/* Max players adjustment for private leagues */}
          {activeLeague.visibility === 'private' && (
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <span className="font-bold text-zinc-200">Límite de jugadores (liga privada):</span>{' '}
                <span className="text-zinc-400">
                  actualmente {activeLeague.memberCount} / {activeLeague.maxPlayers ?? '∞'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[6, 10, 15, 20].map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    disabled={cap < activeLeague.memberCount}
                    onClick={() => onUpdateLeague(activeLeague.id, { maxPlayers: cap })}
                    className={`px-3 py-1 rounded-lg font-mono-f1 text-xs font-bold border cursor-pointer disabled:opacity-30 ${
                      activeLeague.maxPlayers === cap
                        ? 'bg-[#e10600] border-[#e10600] text-white'
                        : 'bg-zinc-900 border-white/10 text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    {cap}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Member Roster */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Pilotos inscritos ({activeLeague.memberCount})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {Object.values(activeLeague.members).map((m) => (
                <div
                  key={m.uid}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/45 border border-white/10"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PilotCodeBadge
                      code={m.pilotCode}
                      accentColor={m.accentColor}
                      photoURL={m.photoURL}
                      size="sm"
                    />
                    <span className="text-xs text-zinc-300 truncate">{m.displayName}</span>
                  </div>
                  {m.uid !== activeLeague.adminUid ? (
                    <button
                      type="button"
                      onClick={() => onKickMember(activeLeague.id, m.uid)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      title="Expulsar de la liga"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`¿Seguro que quieres eliminar la liga "${activeLeague.name}"?`)) {
                  onDeleteLeague(activeLeague.id);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-400 hover:bg-red-500/15 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar liga</span>
            </button>
          </div>
        </div>
      )}

      {/* Public Leagues Directory */}
      <div className="f1-card rounded-2xl p-5">
        <div className="f1-card-header pb-3 mb-4 flex items-center justify-between">
          <h3 className="text-base font-black uppercase tracking-wider text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-400" />
            <span>Explorar Ligas Públicas (Acceso Infinito)</span>
          </h3>
          <span className="text-xs font-mono-f1 text-zinc-400">{publicLeagues.length}</span>
        </div>

        {publicLeagues.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6 text-center">
            Aún no hay ligas públicas creadas. ¡Sé el primero en abrir una competición global!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {publicLeagues.map((league) => {
              const joined = Boolean(user && league.memberIds.includes(user.uid));
              return (
                <div
                  key={league.id}
                  className="p-4 rounded-xl bg-black/40 border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-white">{league.name}</span>
                      <span className="font-mono-f1 text-xs text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded">
                        {league.memberCount} / ∞
                      </span>
                    </div>
                    {league.description && (
                      <p className="text-xs text-zinc-400 mt-1">{league.description}</p>
                    )}
                    <div className="flex gap-2 mt-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-300">
                        {league.parcFerme ? '🔒 Parque Cerrado' : '👁️ Porras Abiertas'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-300">
                        Temporada {league.seasonYear}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectLeague(league.id)}
                      className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Ver clasificación
                    </button>
                    {!joined ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          if (!user) {
                            onRequestSignIn();
                            return;
                          }
                          setBusy(true);
                          try {
                            await onJoinPublic(league.id);
                            setFeedback({ type: 'ok', text: `¡Te has unido a "${league.name}"!` });
                          } catch (err: unknown) {
                            setFeedback({ type: 'err', text: (err as Error).message });
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs cursor-pointer"
                      >
                        Unirme gratis
                      </button>
                    ) : (
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-bold">
                        ✓ Inscrito
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

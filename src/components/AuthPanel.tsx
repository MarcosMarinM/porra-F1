import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, LogIn, Mail, UserPlus, X } from 'lucide-react';
import type { TranslateFn } from '../domain/i18n';

export type AuthMode = 'login' | 'signup' | 'reset';

interface AuthPanelProps {
  t: TranslateFn;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignUpEmail: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onSignInGoogle: (demoNewUser?: boolean) => Promise<boolean>;
  isDemoMode?: boolean;
  initialMode?: 'login' | 'signup';
  onSuccess?: () => void;
}

const GoogleGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4 shrink-0' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
    />
    <path
      fill="#34A853"
      d="M3.6 7.4l3.2 2.3C7.7 7.7 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.4z"
    />
    <path
      fill="#FBBC05"
      d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2l-3.2 2.5c1.5 3.3 4.8 5.6 8.9 5.6z"
    />
    <path
      fill="#4285F4"
      d="M21.1 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4c-.3 1.4-1.1 2.5-2.1 3.2l3 2.5c1.8-1.6 2.8-4.1 2.8-7.6z"
    />
  </svg>
);

export const AuthPanel: React.FC<AuthPanelProps> = ({
  t,
  onSignInEmail,
  onSignUpEmail,
  onResetPassword,
  onSignInGoogle,
  isDemoMode = false,
  initialMode = 'login',
  onSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setResetSent(false);
    if (next !== 'signup') {
      setConfirmPassword('');
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSent(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t('auth_err_invalid_email'));
      return;
    }

    if (mode === 'reset') {
      setBusy('email');
      try {
        await onResetPassword(cleanEmail);
        setResetSent(true);
      } catch (err: unknown) {
        setError((err as Error).message || t('auth_err_generic'));
      } finally {
        setBusy(null);
      }
      return;
    }

    if (mode === 'signup') {
      if (password.length < 6) {
        setError(t('auth_err_weak_password'));
        return;
      }
      if (password !== confirmPassword) {
        setError(t('auth_err_passwords_mismatch'));
        return;
      }
    } else if (!password) {
      setError(t('auth_err_invalid_credentials'));
      return;
    }

    setBusy('email');
    try {
      if (mode === 'signup') {
        await onSignUpEmail(cleanEmail, password);
      } else {
        await onSignInEmail(cleanEmail, password);
      }
      onSuccess?.();
    } catch (err: unknown) {
      setError((err as Error).message || t('auth_err_generic'));
    } finally {
      setBusy(null);
    }
  };

  const handleGoogleClick = async (demoNewUser = false) => {
    setError(null);
    setBusy('google');
    try {
      const signedIn = await onSignInGoogle(demoNewUser);
      if (signedIn) onSuccess?.();
    } catch (err: unknown) {
      setError((err as Error).message || t('google_login_error'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      {mode !== 'reset' ? (
        <div className="grid grid-cols-2 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              mode === 'login'
                ? 'border-[#e10600] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t('auth_tab_login')}
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'border-[#e10600] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t('auth_tab_signup')}
          </button>
        </div>
      ) : (
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('auth_back_to_login')}</span>
          </button>
          <h3 className="text-sm font-bold text-white pt-1">{t('auth_reset_title')}</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">{t('auth_reset_desc')}</p>
        </div>
      )}

      {error && (
        <div className="px-3.5 py-2.5 rounded-md bg-red-500/10 border border-red-500/25 text-xs text-red-200 leading-relaxed">
          {error}
        </div>
      )}

      {resetSent && (
        <div className="px-3.5 py-2.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 leading-relaxed">
          {t('auth_reset_sent')}
        </div>
      )}

      <form onSubmit={handleEmailSubmit} className="space-y-3" noValidate>
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            {t('auth_email_label')}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t('auth_email_placeholder')}
            autoComplete="email"
            disabled={busy !== null}
            className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md px-3 py-2 text-sm text-white placeholder:text-zinc-600 outline-none disabled:opacity-50"
          />
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="text-xs font-semibold text-zinc-300">
                {t('auth_password_label')}
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                >
                  {t('auth_forgot_password')}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                disabled={busy !== null}
                className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md pl-3 pr-9 py-2 text-sm text-white placeholder:text-zinc-600 outline-none disabled:opacity-50"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? t('auth_hide_password') : t('auth_show_password')}
                title={showPassword ? t('auth_hide_password') : t('auth_show_password')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {mode === 'signup' && (
              <p className="text-[11px] text-zinc-500 mt-1">{t('auth_password_hint')}</p>
            )}
          </div>
        )}

        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              {t('auth_password_confirm_label')}
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="new-password"
                disabled={busy !== null}
                className="w-full bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md pl-3 pr-9 py-2 text-sm text-white placeholder:text-zinc-600 outline-none disabled:opacity-50"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? t('auth_hide_password') : t('auth_show_password')}
                title={showConfirmPassword ? t('auth_hide_password') : t('auth_show_password')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={busy !== null}
          className="w-full py-2.5 px-4 rounded-md bg-[#e10600] hover:bg-[#c90500] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {mode === 'reset' ? (
            <>
              <KeyRound className="w-4 h-4" />
              <span>
                {busy === 'email' ? t('auth_submitting_reset') : t('auth_reset_submit')}
              </span>
            </>
          ) : mode === 'signup' ? (
            <>
              <Mail className="w-4 h-4" />
              <span>
                {busy === 'email' ? t('auth_submitting_signup') : t('auth_tab_signup')}
              </span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              <span>
                {busy === 'email' ? t('auth_submitting_login') : t('auth_tab_login')}
              </span>
            </>
          )}
        </button>
      </form>

      {mode !== 'reset' && (
        <>
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {t('auth_or_divider')}
            </span>
            <span className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => handleGoogleClick(false)}
            className="w-full py-2.5 px-4 rounded-md bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 disabled:opacity-50 text-zinc-100 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <GoogleGlyph />
            <span>{t('auth_continue_google')}</span>
          </button>

          {isDemoMode && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => handleGoogleClick(true)}
              className="w-full py-2 px-4 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] disabled:opacity-50 text-zinc-300 font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('demo_simulate_signup')}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
};

interface AuthModalProps extends AuthPanelProps {
  onClose: () => void;
  onOpenPrivacy: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  t,
  onClose,
  onOpenPrivacy,
  ...panelProps
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="f1-panel max-w-md w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">{t('auth_modal_title')}</h2>
            <p className="text-xs text-zinc-400 mt-0.5">{t('app_title')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-zinc-400 hover:text-white cursor-pointer"
            aria-label={t('close_btn')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <AuthPanel {...panelProps} t={t} onSuccess={onClose} />

          <p className="text-[11px] text-zinc-500 text-center pt-2 border-t border-white/[0.06]">
            {t('privacy_login_note')}{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              {t('privacy_link')}
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { DEFAULT_TRANSLATIONS, translateKey } from '../domain/i18n';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Porra F1 ErrorBoundary:', error);
  }

  render() {
    if (this.state.error) {
      let lang = 'es';
      try {
        lang = localStorage.getItem('porra_f1_lang') || 'es';
      } catch {
        // ignore storage errors
      }
      const tr = (key: string) => translateKey(DEFAULT_TRANSLATIONS, key, lang);

      return (
        <div className="min-h-screen bg-[#0a0a0d] text-zinc-100 flex items-center justify-center p-6">
          <div className="f1-panel max-w-md w-full p-6 space-y-4 border-t-2 border-t-[#e10600]">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#e10600]">
              {tr('error_red_flag')}
            </div>
            <h1 className="text-lg font-bold text-white">{tr('error_render_title')}</h1>
            <pre className="p-3 rounded-md bg-black/80 border border-white/10 text-[11px] text-red-300 overflow-x-auto whitespace-pre-wrap">
              {this.state.error.message}
            </pre>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 rounded-md bg-[#e10600] text-white font-semibold text-xs uppercase tracking-wider cursor-pointer"
              >
                {tr('error_reload_btn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.clear();
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="px-4 py-2.5 rounded-md bg-white/10 text-zinc-200 font-semibold text-xs cursor-pointer"
              >
                {tr('error_clear_cache_btn')}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

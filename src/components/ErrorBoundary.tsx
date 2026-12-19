import React from 'react';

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
      return (
        <div className="min-h-screen bg-[#0a0a0d] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-zinc-950 border border-[#e10600]/60 p-6 space-y-4">
            <div className="text-xs font-black uppercase tracking-[0.2em] text-[#e10600]">
              🚩 Bandera Roja · Error de interfaz
            </div>
            <h1 className="text-lg font-black text-white">Algo falló al renderizar la pantalla</h1>
            <pre className="p-3 rounded-xl bg-black/80 border border-white/10 text-[11px] text-red-300 overflow-x-auto whitespace-pre-wrap">
              {this.state.error.message}
            </pre>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 rounded-xl bg-[#e10600] text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Recargar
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
                className="px-4 py-2.5 rounded-xl bg-white/10 text-zinc-200 font-bold text-xs cursor-pointer"
              >
                Limpiar caché
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

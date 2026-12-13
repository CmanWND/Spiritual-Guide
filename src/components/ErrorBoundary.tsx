import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ein unerwarteter Fehler ist aufgetreten.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error) {
          friendly = `Datenzugriff fehlgeschlagen (${parsed.operationType || 'Aktion'}): ${parsed.error}`;
        }
      } catch {
        // Plain error message
      }

      return (
        <div className="min-h-screen bg-[#080A12] text-[#EDE9E3] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#111624] border border-white/10 rounded-xl p-8 space-y-4">
            <p className="text-xs tracking-wider text-[#D4AF6A] font-medium">Hinweis zur Sitzung</p>
            <h1 className="text-2xl font-display font-semibold text-[#F6EBD8]">
              Etwas hat den ruhigen Fluss unterbrochen
            </h1>
            <p className="text-sm text-[#B8B4C4] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#D4AF6A] text-[#0B0E17] rounded-lg hover:bg-[#EBD29E] transition-colors whitespace-nowrap"
            >
              Anwendung neu laden
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

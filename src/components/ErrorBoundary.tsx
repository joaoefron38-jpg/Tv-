import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Ocorreu um erro inesperado ao carregar os dados.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        friendly = parsed.error.includes('Missing or insufficient permissions')
          ? 'Sem permissão para aceder a este recurso.'
          : parsed.error;
      }
    } catch {
      if (error.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#080808] px-4 text-white">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#111114] p-7 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#FF263F]" />
            <h1 className="mt-4 font-display text-xl font-bold">Algo correu mal</h1>
            <p className="mt-2 text-sm text-[#CCCCCC]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF263F]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Recarregar página</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Trackback UI error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex items-center justify-center bg-[#0E0E0E] px-4 text-white"
        >
          <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#161616] p-6 text-center space-y-4">
            <h1 className="text-xl font-bold">Algo salió mal en Trackback Sound</h1>
            <p className="text-sm text-[#ABABAB]">
              {(import.meta.env.DEV && this.state.error?.message) ||
                'Ocurrió un error inesperado al renderizar la vista.'}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="rounded-full bg-[#1E1621] border border-[#DB19DF]/60 px-5 py-2 text-sm font-semibold text-[#DB19DF] hover:bg-[#DB19DF]/15 transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

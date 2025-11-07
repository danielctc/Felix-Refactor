import { Component, ReactNode } from 'react';
import { isSupabaseAvailable, getSupabaseError, hasSupabaseEnvVars } from '@/lib/supabase-safe';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const supabaseAvailable = isSupabaseAvailable();
      const supabaseError = getSupabaseError();
      const hasEnvVars = hasSupabaseEnvVars();

      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
          <div className="max-w-2xl space-y-4 text-center">
            <h1 className="text-2xl font-bold text-foreground">Something went wrong</h1>
            
            {!supabaseAvailable && hasEnvVars && (
              <div className="rounded-md border border-warning/50 bg-warning/10 p-4 text-left">
                <p className="text-sm font-semibold text-warning">⚠️ Backend Connection Error</p>
                <p className="mt-1 text-xs text-warning/80">
                  Unable to connect to the backend. Please check your configuration.
                </p>
                {supabaseError && (
                  <pre className="mt-2 overflow-auto text-xs text-warning/70">
                    {supabaseError.message}
                  </pre>
                )}
              </div>
            )}

            {!hasEnvVars && (
              <div className="rounded-md border border-warning/50 bg-warning/10 p-4 text-left">
                <p className="text-sm font-semibold text-warning">⚠️ Configuration Missing</p>
                <p className="mt-1 text-xs text-warning/80">
                  Backend environment variables are not configured. The app is running in offline mode with limited functionality.
                </p>
              </div>
            )}

            <pre className="overflow-auto rounded-lg bg-muted p-4 text-left text-sm text-muted-foreground">
              {this.state.error?.message}
              {'\n\n'}
              {this.state.error?.stack}
            </pre>
            
            <button 
              onClick={() => window.location.reload()}
              className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

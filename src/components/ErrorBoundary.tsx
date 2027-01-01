import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CSIR NET Preparation ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: 24,
            background: 'var(--background)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="empty-state" style={{ maxWidth: 520 }}>
            <h3>Something went wrong</h3>
            <p>{this.state.message}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.hash = '#/subjects';
                window.location.reload();
              }}
            >
              Reload CSIR NET Preparation
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

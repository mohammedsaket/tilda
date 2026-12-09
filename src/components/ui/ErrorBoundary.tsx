import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-[320px] m-gutter-xl bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col items-center justify-center text-center gap-gutter-md"
        >
          <AlertCircle className="w-8 h-8 text-light-error" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-xs items-center max-w-md">
            <h2 className="text-title-md text-light-on-surface">
              {this.props.fallbackTitle ?? 'Something went wrong in Oversight Console'}
            </h2>
            <p className="text-body-md text-light-on-surface-variant">
              {this.state.errorMessage} No 21 CFR Part 11 review decisions were lost.
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

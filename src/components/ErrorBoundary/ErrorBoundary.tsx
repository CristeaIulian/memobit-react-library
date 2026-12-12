import { Component, ErrorInfo, ReactNode } from 'react';

import { logger } from '@memobit/core';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { EmptyState } from '../EmptyState';

import './ErrorBoundary.scss';

export interface ErrorBoundaryProps {
    /** Content to render while no error has been thrown. */
    children: ReactNode;
    /** Title shown above the error message. Defaults to "Something went wrong". */
    title?: string;
    /** Label for the reset button. Defaults to "Try again". */
    resetLabel?: string;
    /**
     * Optional callback invoked when an error is caught. Caught errors are already
     * reported to the hub once error reporting is installed, and always logged to the console.
     */
    onError?: (error: Error, info: ErrorInfo) => void;
    /**
     * Optional render override for the fallback UI. When provided, the default
     * EmptyState fallback is bypassed and the caller is fully in control.
     */
    fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
    error: Error | null;
}

interface ErrorFallbackProps {
    error: Error;
    title?: string;
    resetLabel?: string;
    onReset: () => void;
}

// A function component, so the fallback can read the language from context.
const ErrorFallback = ({ error, title, resetLabel, onReset }: ErrorFallbackProps): ReactNode => {
    const t = useMessages(libMessages);
    return (
        <div className="error-boundary">
            <EmptyState
                icon="warning"
                title={title ?? t.errorTitle}
                description={error.message || t.errorDescription}
                primary={{
                    text: resetLabel ?? t.errorRetry,
                    variant: 'info',
                    onClick: onReset,
                }}
            />
        </div>
    );
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { error: null };

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        logger.error('ErrorBoundary caught an error', error, { componentStack: info.componentStack ?? undefined });
        this.props.onError?.(error, info);
    }

    private reset = (): void => {
        this.setState({ error: null });
    };

    render(): ReactNode {
        const { error } = this.state;
        const { children, title, resetLabel, fallback } = this.props;

        if (!error) {
            return children;
        }

        if (fallback) {
            return fallback(error, this.reset);
        }

        return <ErrorFallback error={error} title={title} resetLabel={resetLabel} onReset={this.reset} />;
    }
}

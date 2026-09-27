import React from 'react';

interface StatusMessageProps {
    message: string;
}

/**
 * The live region is always in the DOM; only its text changes. A region that is
 * inserted together with its content is unreliable to announce.
 */
export const StatusMessage: React.FC<StatusMessageProps> = ({ message }) => {
    return (
        <div
            data-testid="app-status"
            className={`mb-4 p-3 rounded-md border text-center font-medium transition-colors ${
                message
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-500/30 animate-pulse'
                    : 'sr-only'
            }`}
            role="status"
            aria-live="polite"
            aria-atomic="true"
        >
            {message}
        </div>
    );
};

import React from 'react';

interface StatusMessageProps {
    message: string;
}

/**
 * The live region is always in the DOM; only its text changes. A region that is
 * inserted together with its content is unreliable to announce. The dot is the
 * only decoration: a status line should not compete with the sheet.
 */
export const StatusMessage: React.FC<StatusMessageProps> = ({ message }) => {
    return (
        <div
            data-testid="app-status"
            className={message ? 'ui-alert' : 'sr-only'}
            role="status"
            aria-live="polite"
            aria-atomic="true"
        >
            {message && <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
            {message}
        </div>
    );
};

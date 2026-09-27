import React from 'react';

interface FileInputButtonProps {
    /** Unique id, used to label the input. */
    id: string;
    label: string;
    /** Icon shown in front of the label. */
    Icon: (props: { size: number }) => React.JSX.Element;
    accept?: string;
    testId?: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    className?: string;
}

/**
 * A file picker that behaves like a button but stays reachable by keyboard: the
 * input is visually hidden instead of `display: none`, so it can still receive
 * focus, and the wrapper shows a focus ring through `has-[:focus-visible]`.
 */
export const FileInputButton: React.FC<FileInputButtonProps> = ({
    id,
    label,
    Icon,
    accept,
    testId,
    onChange,
    className = '',
}) => (
    <label
        htmlFor={id}
        className={`inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 has-[:focus-visible]:ring-offset-1 ${className}`}
    >
        <Icon size={14} />
        {label}
        <input
            id={id}
            type="file"
            className="sr-only"
            accept={accept}
            data-testid={testId}
            onChange={onChange}
        />
    </label>
);

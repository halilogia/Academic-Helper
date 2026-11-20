import React from 'react';

interface InputFieldProps {
    label: string;
    name: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const InputField = React.memo(function InputField({ label, name, value, onChange }: InputFieldProps) {
    return (
        <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={name} className="text-xs font-medium text-muted">
                {label}
            </label>
            <input
                type="text"
                id={name}
                name={name}
                value={value}
                onChange={onChange}
                autoComplete="off"
            />
        </div>
    );
});

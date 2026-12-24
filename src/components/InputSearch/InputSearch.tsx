import { FocusEvent, forwardRef, KeyboardEvent, MouseEvent, useImperativeHandle, useRef } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { Icon } from '../Icon';
import { InputText } from '../InputText';
import { Tooltip } from '../Tooltip';

import './InputSearch.scss';

export interface InputSearchProps {
    autoComplete?: 'on' | 'off';
    autoFocus?: boolean;
    disabled?: boolean;
    id?: string;
    label?: string;
    onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
    onChange?: (value: string) => void;
    onClick?: (event: MouseEvent<HTMLInputElement>) => void;
    onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
    onKeyUp?: (event: KeyboardEvent<HTMLInputElement>) => void;
    placeholder?: string;
    readOnly?: boolean;
    required?: boolean;
    value?: string;
    className?: string;
}

export const InputSearch = forwardRef<HTMLInputElement, InputSearchProps>(
    (
        {
            autoComplete = 'off',
            autoFocus,
            disabled,
            id,
            label,
            onBlur,
            onChange,
            onClick,
            onKeyDown,
            onKeyUp,
            placeholder,
            readOnly = false,
            required = false,
            value,
            className = '',
        },
        ref
    ) => {
        const t = useMessages(libMessages);
        const inputRef = useRef<HTMLInputElement>(null);
        useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(ref, () => inputRef.current, []);

        // The input keeps the focus, so the mobile keyboard stays up for the next search.
        const handleClear = () => {
            onChange?.('');
            inputRef.current?.focus();
        };

        const showClearButton = value && value.length > 0 && !disabled && !readOnly;

        return (
            <div className={`input-search ${className}`}>
                <div className="input-search__icon">
                    <Icon name="search" />
                </div>
                <InputText
                    autoComplete={autoComplete}
                    autoFocus={autoFocus}
                    disabled={disabled}
                    id={id}
                    label={label}
                    onBlur={onBlur}
                    onChange={onChange}
                    onClick={onClick}
                    onKeyDown={onKeyDown}
                    onKeyUp={onKeyUp}
                    placeholder={placeholder ?? t.searchPlaceholder}
                    readOnly={readOnly}
                    required={required}
                    value={value}
                    ref={inputRef}
                />
                {showClearButton && (
                    <Tooltip title={t.clearSearch}>
                        <button type="button" className="input-search__clear" onMouseDown={event => event.preventDefault()} onClick={handleClear}>
                            <Icon name="clear" size="sm" />
                        </button>
                    </Tooltip>
                )}
            </div>
        );
    }
);

InputSearch.displayName = 'InputSearch';

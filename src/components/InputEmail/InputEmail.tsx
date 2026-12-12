import { FocusEvent, forwardRef, KeyboardEvent, MouseEvent, useCallback, useEffect, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';

import { validateEmail } from './validateEmail';

import './InputEmail.scss';

export interface InputEmailProps {
    autoComplete?: 'on' | 'off';
    autoFocus?: boolean;
    disabled?: boolean;
    error?: string;
    highlighted?: boolean;
    id?: string;
    label?: string;
    maxLength?: number;
    onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
    onChange?: (value: string) => void;
    onClick?: (event: MouseEvent<HTMLInputElement>) => void;
    onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
    onKeyUp?: (event: KeyboardEvent<HTMLInputElement>) => void;
    onValidate?: (isValid: boolean) => void;
    placeholder?: string;
    readOnly?: boolean;
    required?: boolean;
    showValidation?: boolean;
    success?: string;
    validateOn?: 'blur' | 'change' | 'both';
    value?: string;
}

export const InputEmail = forwardRef<HTMLInputElement, InputEmailProps>(
    (
        {
            autoComplete = 'on',
            autoFocus,
            disabled,
            error: errorProp,
            highlighted,
            id,
            label,
            maxLength,
            onBlur,
            onChange,
            onClick,
            onKeyDown,
            onKeyUp,
            onValidate,
            placeholder,
            readOnly = false,
            required = false,
            showValidation = false,
            success,
            validateOn = 'blur',
            value,
        },
        ref
    ) => {
        const t = useMessages(libMessages);
        const error = errorProp ?? t.emailInvalid;
        const [isValid, setIsValid] = useState(true);
        const [isTouched, setIsTouched] = useState(false);

        const validateValue = useCallback(
            (val: string): boolean => {
                // If required and empty, it's invalid
                if (required && (!val || val.trim() === '')) {
                    return false;
                }
                // If not required and empty, it's valid
                if (!val || val.trim() === '') {
                    return true;
                }
                // Otherwise check email format
                return validateEmail(val);
            },
            [required]
        );

        useEffect(() => {
            if (value !== undefined) {
                const valid = validateValue(value);
                setIsValid(valid);
                onValidate?.(valid);
            }
        }, [value, onValidate, validateValue]);

        const handleChange = (newValue: string) => {
            onChange?.(newValue);

            if (validateOn === 'change' || validateOn === 'both') {
                const valid = validateValue(newValue);
                setIsValid(valid);
                setIsTouched(true);
                onValidate?.(valid);
            }
        };

        const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
            setIsTouched(true);

            if (validateOn === 'blur' || validateOn === 'both') {
                const valid = validateValue(event.target.value);
                setIsValid(valid);
                onValidate?.(valid);
            }

            onBlur?.(event);
        };

        const showError = showValidation && isTouched && !isValid;

        return (
            <div className={`input-email-wrapper${highlighted ? ' input-email-highlighted' : ''}`}>
                {label && (
                    <label htmlFor={id} className="input-email-label">
                        {label}
                        {required && <span className="input-email-required">*</span>}
                    </label>
                )}
                <input
                    autoComplete={autoComplete}
                    autoFocus={autoFocus}
                    disabled={disabled}
                    type="email"
                    className={`input-email${showError ? ' input-email--error' : ''}${success ? ' input-email-success' : isValid && isTouched && showValidation ? ' input-email--valid' : ''}`}
                    id={id}
                    maxLength={maxLength}
                    placeholder={placeholder}
                    ref={ref}
                    value={value}
                    onBlur={handleBlur}
                    onChange={e => handleChange(e.target.value)}
                    onClick={onClick}
                    onKeyDown={onKeyDown}
                    onKeyUp={onKeyUp}
                    readOnly={readOnly}
                    required={required}
                />
                {showError && <span className="input-email-error-message">{error}</span>}
                {success && <span className="input-email-success-message">{success}</span>}
            </div>
        );
    }
);

InputEmail.displayName = 'InputEmail';

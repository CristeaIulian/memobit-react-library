import React, { type ReactElement, useEffect, useState } from 'react';

import { libMessages } from '../../../contexts/LanguageContext/libMessages';
import { useAuth } from '../../../hooks/useAuth';
import { useMessages } from '../../../hooks/useLanguage';
import type { MfaMethod } from '../../../types/auth.types';
import { Button } from '../../Button';
import { Checkbox } from '../../Checkbox';
import { InputPassword } from '../../InputPassword';
import { InputText } from '../../InputText';
import { Toast } from '../../Toast';

import './Login.scss';

export interface LoginProps {
    redirectPath?: string;
}

export function Login({ redirectPath = '/' }: LoginProps): ReactElement {
    const t = useMessages(libMessages);
    const { login, verifyMfa, config, isAuthenticated } = useAuth();
    const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [mfaMethod, setMfaMethod] = useState<MfaMethod>('totp');
    const [mfaCode, setMfaCode] = useState('');
    const [trustDevice, setTrustDevice] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showSessionExpiredToast, setShowSessionExpiredToast] = useState(false);

    useEffect(() => {
        if (isAuthenticated) {
            window.location.href = redirectPath;
        }
    }, [isAuthenticated, redirectPath]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('session_expired') === 'true') {
            setShowSessionExpiredToast(true);
            const newUrl = window.location.pathname;
            window.history.replaceState({}, '', newUrl);
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!username || !password) {
            setError(t.loginRequired);
            return;
        }

        setIsLoading(true);
        try {
            const outcome = await login({ username, password, rememberMe });
            if (outcome.mfaRequired) {
                setMfaMethod(outcome.method ?? 'totp');
                setMfaCode('');
                setStep('mfa');
            }
            // Otherwise the isAuthenticated effect redirects.
        } catch (err) {
            setError(err instanceof Error ? err.message : t.loginFailed);
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyMfa = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!mfaCode.trim()) {
            setError(t.loginCodeRequired);
            return;
        }

        setIsLoading(true);
        try {
            await verifyMfa(mfaCode.trim(), trustDevice);
            // Success → isAuthenticated effect redirects.
        } catch (err) {
            setError(err instanceof Error ? err.message : t.loginVerifyFailed);
        } finally {
            setIsLoading(false);
        }
    };

    const backToCredentials = () => {
        setStep('credentials');
        setMfaCode('');
        setError('');
    };

    const mfaHint = mfaMethod === 'email' ? t.loginEmailHint : t.loginAppHint;

    return (
        <>
            <div className="LoginPage">
                <div className="LoginPage__card">
                    <h1 className="LoginPage__title">{config.appName || t.loginTitle}</h1>

                    {step === 'credentials' ? (
                        <form onSubmit={handleSubmit} className="LoginPage__form">
                            <InputText
                                placeholder={t.loginUsername}
                                value={username}
                                onChange={value => setUsername(value)}
                                required
                                autoFocus
                                disabled={isLoading}
                            />

                            <InputPassword
                                placeholder={t.loginPassword}
                                value={password}
                                onChange={value => setPassword(value)}
                                required
                                disabled={isLoading}
                            />

                            <Checkbox checked={rememberMe} onChange={checked => setRememberMe(checked)} label={t.loginRemember} disabled={isLoading} />

                            {error && <div className="LoginPage__error">{error}</div>}

                            <Button type="submit" variant="info" icon="key" loading={isLoading} fullWidth>
                                {t.loginSignIn}
                            </Button>
                        </form>
                    ) : (
                        <form onSubmit={handleVerifyMfa} className="LoginPage__form">
                            <p className="LoginPage__hint">{mfaHint}</p>

                            <InputText
                                placeholder={t.loginCode}
                                value={mfaCode}
                                onChange={value => setMfaCode(value)}
                                required
                                autoFocus
                                disabled={isLoading}
                            />

                            <Checkbox checked={trustDevice} onChange={checked => setTrustDevice(checked)} label={t.loginTrustDevice} disabled={isLoading} />

                            {error && <div className="LoginPage__error">{error}</div>}

                            <Button type="submit" variant="info" icon="key" loading={isLoading} fullWidth>
                                {t.loginVerify}
                            </Button>

                            <Button type="button" variant="default" icon="clear" disabled={isLoading} fullWidth onClick={backToCredentials}>
                                {t.back}
                            </Button>
                        </form>
                    )}
                </div>
            </div>
            {showSessionExpiredToast && <Toast message={t.loginSessionExpired} type="warning" onClose={() => setShowSessionExpiredToast(false)} />}
        </>
    );
}

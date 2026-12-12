import { type ReactElement, useCallback, useEffect, useState } from 'react';

import { QRCodeSVG } from 'qrcode.react';

import { libMessages } from '../../../contexts/LanguageContext/libMessages';
import { buildRequestHeaders, HttpMethod } from '../../../helpers/Http';
import { useAuth } from '../../../hooks/useAuth';
import { useMessages } from '../../../hooks/useLanguage';
import type { MfaMethod } from '../../../types/auth.types';
import { Button } from '../../Button';
import { InputPassword } from '../../InputPassword';
import { InputText } from '../../InputText';
import { Modal } from '../../Modal';
import { Toast, type ToastDetails } from '../../Toast';

import './MfaSetupModal.scss';

interface MfaSetupModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type View = 'loading' | 'overview' | 'totp-setup' | 'email-setup' | 'recovery' | 'disable' | 'regen';

export function MfaSetupModal({ isOpen, onClose }: MfaSetupModalProps): ReactElement {
    const t = useMessages(libMessages);
    const { config } = useAuth();
    const [view, setView] = useState<View>('loading');
    const [enabled, setEnabled] = useState(false);
    const [method, setMethod] = useState<MfaMethod | null>(null);
    const [secret, setSecret] = useState('');
    const [otpauthUri, setOtpauthUri] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [toast, setToast] = useState<ToastDetails | null>(null);

    // Authenticated POST with the double-submit CSRF token (cookie → header),
    // mirroring ChangePasswordModal. GET status has no CSRF requirement.
    const post = useCallback(
        async (path: string, body?: Record<string, unknown>): Promise<Record<string, unknown>> => {
            const response = await fetch(`${config.apiBaseUrl}${path}`, {
                method: HttpMethod.Post,
                credentials: 'include',
                headers: buildRequestHeaders(HttpMethod.Post),
                body: body ? JSON.stringify(body) : undefined,
            });
            const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
            if (!response.ok) {
                throw new Error((data.error as string) || t.requestFailed);
            }
            return data;
        },
        [config.apiBaseUrl, t]
    );

    const loadStatus = useCallback(async () => {
        setView('loading');
        setError('');
        try {
            const response = await fetch(`${config.apiBaseUrl}/auth/mfaStatus`, { credentials: 'include' });
            const data = await response.json();
            setEnabled(Boolean(data.enabled));
            setMethod((data.method as MfaMethod) ?? null);
            setView('overview');
        } catch {
            setError(t.mfaLoadFailed);
            setView('overview');
        }
    }, [config.apiBaseUrl, t]);

    useEffect(() => {
        if (isOpen) {
            setCode('');
            setPassword('');
            setError('');
            setRecoveryCodes([]);
            loadStatus();
        }
    }, [isOpen, loadStatus]);

    const run = async (fn: () => Promise<void>) => {
        setBusy(true);
        setError('');
        try {
            await fn();
        } catch (err) {
            setError(err instanceof Error ? err.message : t.somethingWentWrong);
        } finally {
            setBusy(false);
        }
    };

    const startTotp = () =>
        run(async () => {
            const data = await post('/auth/mfaSetupTotp');
            setSecret((data.secret as string) || '');
            setOtpauthUri((data.otpauthUri as string) || '');
            setCode('');
            setView('totp-setup');
        });

    const confirmTotp = () =>
        run(async () => {
            const data = await post('/auth/mfaConfirmTotp', { code: code.trim() });
            setRecoveryCodes((data.recoveryCodes as string[]) || []);
            setView('recovery');
        });

    const startEmail = () =>
        run(async () => {
            await post('/auth/mfaEnableEmail');
            setCode('');
            setView('email-setup');
        });

    const confirmEmail = () =>
        run(async () => {
            const data = await post('/auth/mfaConfirmEmail', { code: code.trim() });
            setRecoveryCodes((data.recoveryCodes as string[]) || []);
            setView('recovery');
        });

    const doDisable = () =>
        run(async () => {
            await post('/auth/mfaDisable', { password });
            setToast({ message: t.mfaDisabledDone, type: 'success' });
            setPassword('');
            await loadStatus();
        });

    const doRegen = () =>
        run(async () => {
            const data = await post('/auth/mfaRegenRecovery', { password });
            setRecoveryCodes((data.recoveryCodes as string[]) || []);
            setPassword('');
            setView('recovery');
        });

    const doForget = () =>
        run(async () => {
            await post('/auth/mfaForgetDevices');
            setToast({ message: t.mfaDevicesSignedOut, type: 'success' });
        });

    const copyRecovery = () => {
        void navigator.clipboard?.writeText(recoveryCodes.join('\n'));
        setToast({ message: t.mfaCodesCopied, type: 'success' });
    };

    const formattedSecret = secret.replace(/(.{4})/g, '$1 ').trim();

    const renderBody = () => {
        switch (view) {
            case 'loading':
                return <p className="MfaSetupModal__hint">{t.loading}</p>;

            case 'overview':
                return (
                    <div className="MfaSetupModal__section">
                        <p className="MfaSetupModal__status">
                            {t.mfaStatus} <strong>{enabled ? (method === 'email' ? t.mfaEnabledEmail : t.mfaEnabledApp) : t.mfaOff}</strong>
                        </p>
                        {!enabled ? (
                            <>
                                <p className="MfaSetupModal__hint">{t.mfaIntro}</p>
                                <Button variant="info" fullWidth disabled={busy} onClick={startTotp}>
                                    {t.mfaSetupApp}
                                </Button>
                                <Button variant="default" fullWidth disabled={busy} onClick={startEmail}>
                                    {t.mfaSetupEmail}
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button variant="default" fullWidth disabled={busy} onClick={() => setView('regen')}>
                                    {t.mfaRegen}
                                </Button>
                                <Button variant="default" fullWidth disabled={busy} onClick={() => run(doForget)}>
                                    {t.mfaForget}
                                </Button>
                                <Button variant="danger" icon="lock" fullWidth disabled={busy} onClick={() => setView('disable')}>
                                    {t.mfaDisable}
                                </Button>
                            </>
                        )}
                    </div>
                );

            case 'totp-setup':
                return (
                    <div className="MfaSetupModal__section">
                        <p className="MfaSetupModal__hint">{t.mfaScan}</p>
                        {otpauthUri && (
                            <div className="MfaSetupModal__qr">
                                <QRCodeSVG value={otpauthUri} size={192} marginSize={2} />
                            </div>
                        )}
                        <p className="MfaSetupModal__hint MfaSetupModal__hint--muted">{t.mfaCantScan}</p>
                        <div className="MfaSetupModal__secret">{formattedSecret}</div>
                        <InputText placeholder={t.mfaAppCode} value={code} onChange={setCode} autoFocus disabled={busy} />
                        <Button variant="info" icon="key" fullWidth loading={busy} onClick={confirmTotp}>
                            {t.mfaVerifyEnable}
                        </Button>
                    </div>
                );

            case 'email-setup':
                return (
                    <div className="MfaSetupModal__section">
                        <p className="MfaSetupModal__hint">{t.mfaEmailSent}</p>
                        <InputText placeholder={t.mfaEmailCode} value={code} onChange={setCode} autoFocus disabled={busy} />
                        <Button variant="info" icon="key" fullWidth loading={busy} onClick={confirmEmail}>
                            {t.mfaVerifyEnable}
                        </Button>
                        <Button variant="default" fullWidth disabled={busy} onClick={startEmail}>
                            {t.mfaResend}
                        </Button>
                    </div>
                );

            case 'recovery':
                return (
                    <div className="MfaSetupModal__section">
                        <p className="MfaSetupModal__hint">{t.mfaRecoveryHint(method === 'email')}</p>
                        <ul className="MfaSetupModal__codes">
                            {recoveryCodes.map(c => (
                                <li key={c}>{c}</li>
                            ))}
                        </ul>
                        <Button variant="default" fullWidth disabled={busy} onClick={copyRecovery}>
                            {t.mfaCopyCodes}
                        </Button>
                        <Button variant="success" fullWidth disabled={busy} onClick={loadStatus}>
                            {t.mfaSaved}
                        </Button>
                    </div>
                );

            case 'disable':
                return (
                    <div className="MfaSetupModal__section">
                        <p className="MfaSetupModal__hint">{t.mfaDisableHint}</p>
                        <InputPassword placeholder={t.mfaCurrentPassword} value={password} onChange={setPassword} autoFocus disabled={busy} />
                        <Button variant="danger" icon="lock" fullWidth loading={busy} onClick={doDisable}>
                            {t.mfaDisable}
                        </Button>
                        <Button variant="default" icon="clear" fullWidth disabled={busy} onClick={() => setView('overview')}>
                            {t.cancel}
                        </Button>
                    </div>
                );

            case 'regen':
                return (
                    <div className="MfaSetupModal__section">
                        <p className="MfaSetupModal__hint">{t.mfaRegenHint}</p>
                        <InputPassword placeholder={t.mfaCurrentPassword} value={password} onChange={setPassword} autoFocus disabled={busy} />
                        <Button variant="info" icon="key" fullWidth loading={busy} onClick={doRegen}>
                            {t.mfaGenerate}
                        </Button>
                        <Button variant="default" icon="clear" fullWidth disabled={busy} onClick={() => setView('overview')}>
                            {t.cancel}
                        </Button>
                    </div>
                );
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={t.mfaTitle} titleIcon="key" size="medium">
            <div className="MfaSetupModal">
                {renderBody()}
                {error && <div className="MfaSetupModal__error">{error}</div>}
            </div>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </Modal>
    );
}

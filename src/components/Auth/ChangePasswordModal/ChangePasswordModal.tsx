import { type ReactElement, useEffect, useState } from 'react';

import { libMessages } from '../../../contexts/LanguageContext/libMessages';
import { buildRequestHeaders, HttpMethod, readErrorMessage } from '../../../helpers/Http';
import { useAuth } from '../../../hooks/useAuth';
import { useMessages } from '../../../hooks/useLanguage';
import { InputPassword } from '../../InputPassword';
import { Modal } from '../../Modal';
import { Toast, type ToastDetails } from '../../Toast';

import './ChangePasswordModal.scss';

interface ChangePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps): ReactElement {
    const t = useMessages(libMessages);
    const { config } = useAuth();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [toast, setToast] = useState<ToastDetails | null>(null);

    useEffect(() => {
        if (isOpen) {
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setError('');
        }
    }, [isOpen]);

    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            setError(t.passwordAllRequired);
            return;
        }

        if (newPassword !== confirmPassword) {
            setError(t.passwordMismatch);
            return;
        }

        if (newPassword.length < 8) {
            setError(t.passwordTooShort);
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            const response = await fetch(`${config.apiBaseUrl}/auth/changePassword`, {
                method: HttpMethod.Post,
                credentials: 'include',
                headers: buildRequestHeaders(HttpMethod.Post),
                body: JSON.stringify({
                    currentPassword,
                    newPassword,
                }),
            });

            if (!response.ok) {
                throw new Error(await readErrorMessage(response));
            }

            setToast({ message: t.passwordChanged, type: 'success' });
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : t.passwordChangeFailed;
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCloseToast = () => {
        setToast(null);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t.accountChangePassword}
            size="medium"
            primary={{
                text: isLoading ? t.passwordChanging : t.accountChangePassword,
                onClick: handleChangePassword,
                icon: 'lock',
                variant: 'success',
                disabled: isLoading,
            }}
            secondary={{
                text: t.cancel,
                onClick: onClose,
                icon: 'clear',
                variant: 'default',
                disabled: isLoading,
            }}
        >
            <div className="ChangePasswordModal">
                <div className="ChangePasswordModal__field">
                    <label htmlFor="current-password" className="ChangePasswordModal__label">
                        {t.passwordCurrent}
                    </label>
                    <InputPassword
                        id="current-password"
                        value={currentPassword}
                        onChange={value => setCurrentPassword(value)}
                        placeholder={t.passwordCurrentPlaceholder}
                        disabled={isLoading}
                        autoFocus
                    />
                </div>

                <div className="ChangePasswordModal__field">
                    <label htmlFor="new-password" className="ChangePasswordModal__label">
                        {t.passwordNew}
                    </label>
                    <InputPassword
                        id="new-password"
                        value={newPassword}
                        onChange={value => setNewPassword(value)}
                        placeholder={t.passwordNewPlaceholder}
                        disabled={isLoading}
                    />
                </div>

                <div className="ChangePasswordModal__field">
                    <label htmlFor="confirm-password" className="ChangePasswordModal__label">
                        {t.passwordConfirm}
                    </label>
                    <InputPassword
                        id="confirm-password"
                        value={confirmPassword}
                        onChange={value => setConfirmPassword(value)}
                        placeholder={t.passwordConfirmPlaceholder}
                        disabled={isLoading}
                    />
                </div>

                {error && <div className="ChangePasswordModal__error">{error}</div>}
            </div>

            {toast && <Toast message={toast.message} type={toast.type} onClose={handleCloseToast} />}
        </Modal>
    );
}

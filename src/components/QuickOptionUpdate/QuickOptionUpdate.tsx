import React, { useEffect, useState } from 'react';

import { logger } from '@memobit/core';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { IconName } from '../Icon';
import { Modal } from '../Modal';
import { Radio } from '../Radio';

import './QuickOptionUpdate.scss';

interface QuickOptionUpdateProps {
    icon?: IconName;
    isOpen: boolean;
    list: { key: string; label: string }[];
    onClose: () => void;
    onSave: (value: string | number) => Promise<void> | void;
    title: string;
    value: string;
}

export const QuickOptionUpdate: React.FC<QuickOptionUpdateProps> = ({ isOpen = false, list, title, onClose, onSave, icon, value }) => {
    const t = useMessages(libMessages);
    const [workingValue, setWorkingValue] = useState<string | number>(value);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        setWorkingValue(value);
    }, [value]);

    const handleSave = async () => {
        if (!workingValue) {
            setError(t.quickSelectValue);
            return;
        }

        setLoading(true);
        setError('');

        try {
            await onSave(workingValue);
        } catch (err) {
            setError(err instanceof Error ? err.message : t.quickSaveFailed);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (newValue: string | number | boolean) => {
        if (typeof newValue === 'string' || typeof newValue === 'number') {
            setWorkingValue(newValue);
        } else {
            logger.error('QuickOptionUpdate received an unsupported value type', undefined, { type: typeof newValue });
        }
    };

    return (
        <div className="quick-set">
            <Modal
                isOpen={isOpen}
                titleIcon={icon}
                title={title}
                size="small"
                onClose={onClose}
                onOverlayClick={onClose}
                secondary={{ text: t.cancel, variant: 'default', disabled: loading, onClick: onClose }}
                primary={{ text: loading ? t.saving : t.save, variant: 'success', disabled: loading || !workingValue, onClick: handleSave }}
            >
                <div className="quick-set-list">
                    {list &&
                        list.map(({ key, label }) => (
                            <Radio
                                key={`quick-update-ownership-${key}`}
                                name="ownership"
                                label={label}
                                checked={workingValue === key}
                                value={key}
                                onChange={key => handleInputChange(key)}
                            />
                        ))}
                </div>

                {error && <div className="error-message">{error}</div>}
            </Modal>
        </div>
    );
};

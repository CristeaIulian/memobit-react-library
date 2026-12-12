import { FC, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { IconName } from '../Icon';
import { InputNumber } from '../InputNumber';
import { Modal } from '../Modal';

import './QuickNumberUpdate.scss';

interface QuickNumberUpdateProps {
    icon?: IconName;
    isOpen?: boolean;
    max?: number;
    min?: number;
    onClose: () => void;
    onSave: (value: number | undefined) => Promise<void> | void;
    title: string;
    value: number;
}

export const QuickNumberUpdate: FC<QuickNumberUpdateProps> = ({ isOpen = false, title, onClose, onSave, icon, value, min, max }: QuickNumberUpdateProps) => {
    const t = useMessages(libMessages);
    const [currentValue, setCurrentValue] = useState<number | undefined>(value);
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const handleSave = async () => {
        setIsSaving(true);
        await onSave(currentValue);
        setIsSaving(false);
        onClose();
    };

    const handleChange = (newValue: number | undefined): void => {
        setCurrentValue(newValue);
    };

    return (
        <Modal
            isOpen={isOpen}
            titleIcon={icon}
            title={title}
            size="small"
            onClose={onClose}
            onOverlayClick={onClose}
            secondary={{ text: t.cancel, variant: 'default', disabled: isSaving, onClick: onClose }}
            primary={{ text: isSaving ? t.saving : t.save, variant: 'success', disabled: isSaving, onClick: handleSave }}
        >
            <div className="quick-number-update">
                <div className="quick-number-update-content">
                    <InputNumber
                        autoFocus
                        min={min}
                        max={max}
                        value={currentValue}
                        onChange={handleChange}
                        onKeyDown={e => {
                            if (e.key === 'Enter') {
                                handleSave();
                            }
                        }}
                    />
                </div>
            </div>
        </Modal>
    );
};

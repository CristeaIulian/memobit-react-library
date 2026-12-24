import React from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { type ExternalButtonConfig } from '../Button';
import { Modal } from '../Modal';

import './ConfirmDialog.scss';

interface ConfirmDialogProps {
    isOpen: boolean;
    message: string;
    title: string;
    confirm?: Partial<ExternalButtonConfig>;
    cancel?: Partial<ExternalButtonConfig>;
    /** The button selected as the dialog opens, which Enter presses. Pass 'cancel' when confirming cannot be undone. */
    defaultButton?: 'confirm' | 'cancel';
    usePortal?: boolean;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    isOpen = false,
    message,
    title,
    confirm,
    cancel,
    defaultButton = 'confirm',
    usePortal = false,
}: ConfirmDialogProps) => {
    const t = useMessages(libMessages);
    const cancelButtonProps = {
        variant: cancel?.variant || 'default',
        icon: cancel?.icon || 'clear',
        onClick: cancel?.onClick,
        disabled: cancel?.disabled,
        text: cancel?.text || t.cancel,
    };

    return (
        <Modal
            isOpen={isOpen}
            title={title}
            onClose={cancel?.onClick ? () => (cancel.onClick as () => void)() : undefined}
            size="small"
            className="confirm-dialog"
            usePortal={usePortal}
            defaultButton={defaultButton === 'cancel' ? 'secondary' : 'primary'}
            primary={{
                variant: confirm?.variant || 'danger',
                icon: confirm?.icon || 'checkmark',
                onClick: confirm?.onClick,
                disabled: confirm?.disabled,
                text: confirm?.text || t.confirm,
            }}
            secondary={cancelButtonProps}
        >
            <div className="confirm-dialog__body">
                <p>{message}</p>
            </div>
        </Modal>
    );
};
export default ConfirmDialog;

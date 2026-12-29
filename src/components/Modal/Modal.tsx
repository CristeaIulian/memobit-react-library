import { FC, MouseEvent, ReactElement, ReactNode, useCallback, useEffect, useRef } from 'react';

import { createPortal } from 'react-dom';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { playExitAnimation } from '../../helpers/playExitAnimation';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { useComponentEffect } from '../../hooks/useComponentEffect';
import { useMessages } from '../../hooks/useLanguage';
import { Button, type ExternalButtonConfig } from '../Button';
import { Icon, IconName } from '../Icon';
import { Tooltip } from '../Tooltip';

import { isTopmostOverlay, useModalKeyboard } from './useModalKeyboard';

import './Modal.scss';

interface ModalProps {
    children?: ReactNode;
    className?: string;
    /**
     * The footer button selected as the modal opens, which Enter presses. A modal with fields in its body starts
     * with none selected; Left or Right then goes to this one.
     */
    defaultButton?: 'primary' | 'secondary' | 'tertiary';
    isOpen: boolean;
    noPadding?: boolean;
    onClose?: () => void;
    onOverlayClick?: (event: MouseEvent) => void;
    primary?: ExternalButtonConfig;
    secondary?: ExternalButtonConfig;
    size?: 'small' | 'medium' | 'large' | 'auto';
    /**
     * Grows the modal to the full height the overlay allows instead of hugging its
     * content. For a body that is a viewport onto something longer — a day's hour grid, a
     * long list — where a content-height modal leaves it squinting through a letterbox.
     */
    fullHeight?: boolean;
    tertiary?: ExternalButtonConfig;
    title?: string;
    titleIcon?: IconName;
    usePortal?: boolean;
}

export const Modal: FC<ModalProps> = ({
    children,
    className,
    defaultButton = 'primary',
    fullHeight = false,
    isOpen,
    noPadding = false,
    onClose,
    onOverlayClick,
    primary,
    secondary,
    size = 'auto',
    tertiary,
    title,
    titleIcon,
    usePortal = false,
}: ModalProps): ReactElement | null => {
    const t = useMessages(libMessages);
    const effectClass = useComponentEffect('Modal');
    useBodyScrollLock(isOpen);

    const modalRef = useRef<HTMLDivElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const defaultButtonRef = useRef<HTMLButtonElement>(null);
    useModalKeyboard({ isOpen, overlayRef, modalRef, defaultButtonRef });

    const attachOverlay = useCallback((overlay: HTMLDivElement | null) => {
        if (!overlay) return;
        overlayRef.current = overlay;

        return () => {
            overlayRef.current = null;
            playExitAnimation(overlay, 'modal-overlay--leaving');
        };
    }, []);

    // Escape must close only the topmost modal. Every open Modal attaches its
    // own document listener, so without this one keypress closed the whole
    // stack — a dialog opened on top of another took its parent down with it,
    // dumping the user out of a context they were part-way through.
    //
    // Topmost is decided by DOM order rather than a mount-order registry:
    // React runs child effects before parent ones, so a registry ends up
    // listing an enclosing modal *after* the one rendered inside it. The
    // overlays are appended in paint order, so the last one is the real top.
    useEffect(() => {
        if (!isOpen) return;

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || !onClose) return;
            if (!isTopmostOverlay(overlayRef.current)) return;
            event.stopPropagation();
            onClose();
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const hasFooter = primary || secondary || tertiary;

    const modalContent = (
        <div ref={attachOverlay} className="modal-overlay" onClick={onOverlayClick}>
            <div
                ref={modalRef}
                tabIndex={-1}
                className={`modal modal--${size} ${fullHeight ? 'modal--full-height' : ''} ${className || ''} ${effectClass}`}
                onClick={e => e.stopPropagation()}
            >
                <div className="modal__header">
                    <h2>
                        {titleIcon ? <Icon name={titleIcon} /> : null} {title}
                    </h2>
                    <Tooltip title={t.closeModal}>
                        <Button className="modal__close" icon="clear" onClick={onClose} size="medium" variant="ghost" />
                    </Tooltip>
                </div>
                {children !== undefined && children !== null && <div className={`modal__body ${noPadding ? 'modal__body--no-padding' : ''}`}>{children}</div>}
                {hasFooter && (
                    <div className="modal__footer">
                        {tertiary && (
                            <Button
                                ref={defaultButton === 'tertiary' ? defaultButtonRef : undefined}
                                variant={tertiary.variant || 'default'}
                                icon={tertiary.icon}
                                onClick={tertiary.onClick}
                                disabled={tertiary.disabled}
                            >
                                {tertiary.text}
                            </Button>
                        )}
                        {secondary && (
                            <Button
                                ref={defaultButton === 'secondary' ? defaultButtonRef : undefined}
                                variant={secondary.variant || 'default'}
                                icon={secondary.icon || 'clear'}
                                onClick={secondary.onClick}
                                disabled={secondary.disabled}
                            >
                                {secondary.text}
                            </Button>
                        )}
                        {primary && (
                            <Button
                                ref={defaultButton === 'primary' ? defaultButtonRef : undefined}
                                variant={primary.variant || 'success'}
                                icon={primary.icon || 'checkmark'}
                                onClick={primary.onClick}
                                disabled={primary.disabled}
                            >
                                {primary.text}
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );

    if (usePortal) {
        return createPortal(modalContent, document.body);
    }

    return modalContent;
};

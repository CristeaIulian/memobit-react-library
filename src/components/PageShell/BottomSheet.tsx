import { FC, ReactNode, useEffect, useRef } from 'react';

import { createPortal } from 'react-dom';

import { useExitAnimation } from '../../hooks/useExitAnimation';

import { useSwipeToClose } from './useSwipeToClose';

/** Sheets open now: the page scrolls again once the last one closes. */
let openSheets = 0;
const OPEN_CLASS = 'page-sheet-open';

interface BottomSheetProps {
    isOpen: boolean;
    title: string;
    onClose: () => void;
    /** Shown before the title, e.g. a back button. */
    start?: ReactNode;
    /** Shown after the title, e.g. "Clear all". */
    end?: ReactNode;
    footer?: ReactNode;
    /** Takes nearly the whole screen instead of growing with its content. */
    tall?: boolean;
    children: ReactNode;
}

/** A phone sheet that slides up from the bottom edge. Pulling it down, Escape or a tap on the backdrop closes it. */
export const BottomSheet: FC<BottomSheetProps> = ({ isOpen, title, onClose, start, end, footer, tall = false, children }) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);

    const attachRoot = useExitAnimation('page-sheet--leaving', rootRef);

    useSwipeToClose({ root: rootRef, panel: panelRef, backdrop: backdropRef }, isOpen, onClose);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        // A class, not an inline style: a dialog or drawer saves and restores the body's inline styles (useBodyScrollLock),
        // and when one closed out of order with a sheet, the page was left unable to scroll.
        openSheets += 1;
        document.body.classList.add(OPEN_CLASS);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            openSheets -= 1;
            if (openSheets === 0) document.body.classList.remove(OPEN_CLASS);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div className="page-sheet" ref={attachRoot}>
            <div className="page-sheet__backdrop" ref={backdropRef} onClick={onClose} />
            <div ref={panelRef} className={['page-sheet__panel', tall ? 'page-sheet__panel--tall' : ''].filter(Boolean).join(' ')}>
                <span className="page-sheet__grab" />
                <div className="page-sheet__header">
                    {start}
                    <span className="page-sheet__title">{title}</span>
                    {end}
                </div>
                <div className="page-sheet__body">{children}</div>
                {footer && <div className="page-sheet__footer">{footer}</div>}
            </div>
        </div>,
        document.body
    );
};

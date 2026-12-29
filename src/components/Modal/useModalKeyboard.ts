import { type RefObject, useEffect } from 'react';

const FIELDS = 'input:not([type="hidden"]), select, textarea, [contenteditable="true"]';
const FOCUSABLE = `a[href], button:not(:disabled), ${FIELDS}, [tabindex]:not([tabindex="-1"])`;
const FOOTER_BUTTONS = '.modal__footer button:not(:disabled)';

interface ModalKeyboardOptions {
    isOpen: boolean;
    overlayRef: RefObject<HTMLDivElement | null>;
    modalRef: RefObject<HTMLDivElement | null>;
    /** The footer button Enter presses right after the modal opens. */
    defaultButtonRef: RefObject<HTMLButtonElement | null>;
}

const findAll = (root: HTMLElement, selector: string): HTMLElement[] =>
    [...root.querySelectorAll<HTMLElement>(selector)].filter(element => !element.matches(':disabled') && element.getClientRects().length > 0);

/** The last overlay in the document is the one on top, see the note on Escape in Modal. One that is fading out (inert) no longer counts. */
export const isTopmostOverlay = (overlay: HTMLElement | null): boolean => {
    const overlays = document.querySelectorAll('.modal-overlay:not([inert], [inert] *)');
    return overlay !== null && overlays[overlays.length - 1] === overlay;
};

/**
 * Keyboard use of a modal, as in a Windows dialog: a footer button is selected as it opens, so Enter presses it,
 * Left and Right move between the footer buttons, and Tab stays inside the modal. Closing it gives the focus back.
 */
export const useModalKeyboard = ({ isOpen, overlayRef, modalRef, defaultButtonRef }: ModalKeyboardOptions): void => {
    useEffect(() => {
        const modal = modalRef.current;
        if (!isOpen || !modal) return;

        const previous = document.activeElement;
        // A field with autoFocus already has it.
        if (!modal.contains(previous)) {
            const footerButtons = findAll(modal, FOOTER_BUTTONS);
            const preferred = footerButtons.find(button => button === defaultButtonRef.current) ?? footerButtons[footerButtons.length - 1];
            // A form starts on the modal itself: Enter must not save it untouched, and focusing a field would open a phone's keyboard.
            const isForm = findAll(modal, `.modal__body :is(${FIELDS})`).length > 0;
            (isForm ? modal : (preferred ?? modal)).focus({ preventScroll: true });
        }

        return () => {
            const focusLeft = document.activeElement !== document.body && !modal.contains(document.activeElement);
            if (focusLeft || !(previous instanceof HTMLElement) || !previous.isConnected || modal.contains(previous)) return;
            // Focusing a field again would reopen its suggestions or a phone's keyboard.
            if (!previous.matches(FIELDS)) previous.focus({ preventScroll: true });
        };
    }, [isOpen, modalRef, defaultButtonRef]);

    useEffect(() => {
        if (!isOpen) return;

        const moveInFooter = (modal: HTMLElement, step: number): boolean => {
            const active = document.activeElement;
            const buttons = findAll(modal, FOOTER_BUTTONS);
            if (buttons.length === 0) return false;
            const index = buttons.findIndex(button => button === active);
            if (index !== -1) {
                buttons[(index + step + buttons.length) % buttons.length].focus();
                return true;
            }
            // Arrows inside the body belong to its own controls: sliders, radios, text.
            const isIdle = active === document.body || active === modal || (active !== null && active.matches('.modal__close'));
            if (!isIdle) return false;
            (buttons.find(button => button === defaultButtonRef.current) ?? buttons[buttons.length - 1]).focus();
            return true;
        };

        const keepTabInside = (modal: HTMLElement, backwards: boolean): boolean => {
            const active = document.activeElement;
            const focusable = findAll(modal, FOCUSABLE);
            if (focusable.length === 0) return false;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (backwards && (active === first || active === modal || active === document.body)) {
                last.focus();
                return true;
            }
            if (!backwards && (active === last || active === document.body)) {
                first.focus();
                return true;
            }
            return false;
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            const modal = modalRef.current;
            if (!modal || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || !isTopmostOverlay(overlayRef.current)) return;

            let handled = false;
            if (event.key === 'Tab') handled = keepTabInside(modal, event.shiftKey);
            else if (event.key === 'ArrowLeft') handled = moveInFooter(modal, -1);
            else if (event.key === 'ArrowRight') handled = moveInFooter(modal, 1);
            // The Enter that opened the modal, still held down, must not press its default button too.
            else if (event.key === 'Enter' && event.repeat) handled = document.activeElement?.matches(FOOTER_BUTTONS) ?? false;

            if (!handled) return;
            event.preventDefault();
            event.stopPropagation();
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, overlayRef, modalRef, defaultButtonRef]);
};

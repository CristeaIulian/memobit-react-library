import { RefObject, useEffect, useRef } from 'react';

/** Share of the sheet's height it must be pulled down to close on release. */
const CLOSE_SHARE = 0.25;
/** A downward flick this fast (px per ms) closes it whatever the distance. */
const FLICK_SPEED = 0.5;
/** How far the finger moves before the gesture counts as a drag or a scroll. */
const DECIDE_AFTER = 6;
/** Longest settle animation, for when transitionend never fires (reduced motion, hidden tab). */
const SETTLE_FALLBACK_MS = 400;
const SETTLING = 'page-sheet--settling';

interface SwipeRefs {
    root: RefObject<HTMLDivElement | null>;
    panel: RefObject<HTMLDivElement | null>;
    backdrop: RefObject<HTMLDivElement | null>;
}

interface Gesture {
    x: number;
    y: number;
    time: number;
    /** The touch began inside a list already scrolled down: it scrolls back up before the sheet moves. */
    isScrolled: boolean;
    /** The touch began on a slider, which keeps its own drag. */
    isSlider: boolean;
}

const isScrolledAbove = (target: EventTarget | null, panel: HTMLElement): boolean => {
    for (let element = target instanceof Element ? target : null; element && element !== panel; element = element.parentElement) {
        if (element.scrollTop > 0) return true;
    }
    return false;
};

const isSlider = (target: EventTarget | null): boolean => target instanceof Element && target.closest('input[type="range"]') !== null;

/**
 * Lets a bottom sheet be pulled down to close. The sheet follows the finger; let go past a quarter of its
 * height, or flick, and it slides away, otherwise it springs back. A drag inside a list scrolls the list
 * until it is back at its top, and only then moves the sheet.
 */
export const useSwipeToClose = ({ root: rootRef, panel: panelRef, backdrop: backdropRef }: SwipeRefs, isOpen: boolean, onClose: () => void): void => {
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const root = rootRef.current;
        const panel = panelRef.current;
        if (!isOpen || !root || !panel) return;

        let gesture: Gesture | null = null;
        let mode: 'pending' | 'drag' | 'skip' = 'pending';
        let offset = 0;
        let fallback: ReturnType<typeof setTimeout> | undefined;

        const place = (value: number) => {
            offset = value;
            panel.style.transform = value > 0 ? `translateY(${value}px)` : '';
            const backdrop = backdropRef.current;
            if (backdrop) {
                backdrop.style.opacity = value > 0 ? String(Math.max(0, 1 - value / panel.offsetHeight)) : '';
            }
        };

        const settle = (target: number, onDone?: () => void) => {
            root.classList.add(SETTLING);
            const finish = () => {
                clearTimeout(fallback);
                panel.removeEventListener('transitionend', finish);
                root.classList.remove(SETTLING);
                onDone?.();
            };
            panel.addEventListener('transitionend', finish);
            fallback = setTimeout(finish, SETTLE_FALLBACK_MS);
            place(target);
        };

        const handleStart = (event: TouchEvent) => {
            if (event.touches.length !== 1 || root.classList.contains(SETTLING)) {
                gesture = null;
                return;
            }
            const [touch] = event.touches;
            gesture = {
                x: touch.clientX,
                y: touch.clientY,
                time: event.timeStamp,
                isScrolled: isScrolledAbove(event.target, panel),
                isSlider: isSlider(event.target),
            };
            mode = 'pending';
        };

        const handleMove = (event: TouchEvent) => {
            if (!gesture || mode === 'skip') return;
            const [touch] = event.touches;
            const dx = touch.clientX - gesture.x;
            const dy = touch.clientY - gesture.y;

            if (mode === 'pending') {
                if (Math.abs(dx) < DECIDE_AFTER && Math.abs(dy) < DECIDE_AFTER) return;
                const isPullDown = dy > 0 && Math.abs(dy) > Math.abs(dx);
                mode = isPullDown && !gesture.isScrolled && !gesture.isSlider ? 'drag' : 'skip';
                if (mode === 'skip') return;
            }

            event.preventDefault();
            place(Math.max(0, dy));
        };

        const handleEnd = (event: TouchEvent) => {
            if (gesture && mode === 'drag') {
                const speed = offset / Math.max(1, event.timeStamp - gesture.time);
                const isClosing = offset > panel.offsetHeight * CLOSE_SHARE || (speed > FLICK_SPEED && offset > DECIDE_AFTER);
                if (isClosing) {
                    settle(panel.offsetHeight, () => onCloseRef.current());
                } else {
                    settle(0);
                }
            }
            gesture = null;
            mode = 'pending';
        };

        const handleCancel = () => {
            if (mode === 'drag') settle(0);
            gesture = null;
            mode = 'pending';
        };

        panel.addEventListener('touchstart', handleStart, { passive: true });
        panel.addEventListener('touchmove', handleMove, { passive: false });
        panel.addEventListener('touchend', handleEnd);
        panel.addEventListener('touchcancel', handleCancel);

        return () => {
            clearTimeout(fallback);
            panel.removeEventListener('touchstart', handleStart);
            panel.removeEventListener('touchmove', handleMove);
            panel.removeEventListener('touchend', handleEnd);
            panel.removeEventListener('touchcancel', handleCancel);
        };
    }, [isOpen, rootRef, panelRef, backdropRef]);
};

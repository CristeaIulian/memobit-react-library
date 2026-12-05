import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';

/** Dragged this far down (or `closeShare` of the sheet, whichever is less), a release closes it. */
const closeDistance = 100;
const closeShare = 0.3;

/** A flick this fast, in px per ms, closes it from a shorter drag, as phones do. */
const flickSpeed = 0.5;
const flickMinDistance = 24;

/** How long the sheet takes to slide the rest of the way out once let go. */
const settleMs = 200;

/** Starting a drag on one of these would steal its tap. */
const interactiveSelector = 'button, a, input, select, textarea, [contenteditable]';

interface DragState {
    offset: number;
    isDragging: boolean;
    isClosing: boolean;
}

interface Sample {
    y: number;
    time: number;
}

const restingState: DragState = { offset: 0, isDragging: false, isClosing: false };

export interface SheetDrag {
    sheetRef: React.RefObject<HTMLDivElement | null>;
    /** Spread on the parts a drag may start from: the grab handle and the header. */
    handleProps: {
        onPointerDown: (event: PointerEvent<HTMLElement>) => void;
        onPointerMove: (event: PointerEvent<HTMLElement>) => void;
        onPointerUp: (event: PointerEvent<HTMLElement>) => void;
        onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
    };
    sheetStyle: CSSProperties;
    overlayStyle: CSSProperties;
}

/**
 * Pull a bottom sheet down by its top to close it: it follows the finger, and on release it either
 * slides out (past the threshold, or on a flick) and then calls `onClose`, or springs back.
 */
export const useSheetDrag = (isEnabled: boolean, onClose: () => void): SheetDrag => {
    const sheetRef = useRef<HTMLDivElement>(null);
    const pointerRef = useRef<number | null>(null);
    const startRef = useRef(0);
    const samplesRef = useRef<Sample[]>([]);
    const onCloseRef = useRef(onClose);
    const [drag, setDrag] = useState<DragState>(restingState);

    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        if (!drag.isClosing) {
            return;
        }

        const timer = setTimeout(() => {
            onCloseRef.current();
            setDrag(restingState);
        }, settleMs);

        return () => clearTimeout(timer);
    }, [drag.isClosing]);

    const onPointerDown = (event: PointerEvent<HTMLElement>): void => {
        const isOnControl = event.target instanceof Element && event.target.closest(interactiveSelector) !== null;
        if (!isEnabled || drag.isClosing || event.button !== 0 || isOnControl) {
            return;
        }

        event.currentTarget.setPointerCapture(event.pointerId);
        pointerRef.current = event.pointerId;
        startRef.current = event.clientY;
        samplesRef.current = [{ y: event.clientY, time: event.timeStamp }];
        setDrag({ offset: 0, isDragging: true, isClosing: false });
    };

    const onPointerMove = (event: PointerEvent<HTMLElement>): void => {
        if (pointerRef.current !== event.pointerId) {
            return;
        }

        samplesRef.current = [...samplesRef.current.slice(-1), { y: event.clientY, time: event.timeStamp }];
        setDrag({ offset: Math.max(0, event.clientY - startRef.current), isDragging: true, isClosing: false });
    };

    const finish = (event: PointerEvent<HTMLElement>, isCancelled: boolean): void => {
        if (pointerRef.current !== event.pointerId) {
            return;
        }

        pointerRef.current = null;
        const offset = Math.max(0, event.clientY - startRef.current);
        const height = sheetRef.current?.offsetHeight ?? 0;
        const [previous] = samplesRef.current;
        const elapsed = previous ? event.timeStamp - previous.time : 0;
        const speed = previous && elapsed > 0 ? (event.clientY - previous.y) / elapsed : 0;
        const isPastThreshold = offset >= Math.min(closeDistance, height * closeShare);
        const isFlick = offset >= flickMinDistance && speed >= flickSpeed;

        setDrag(!isCancelled && (isPastThreshold || isFlick) ? { offset: height, isDragging: false, isClosing: true } : restingState);
    };

    const fade = drag.offset && sheetRef.current ? Math.max(0, 1 - drag.offset / sheetRef.current.offsetHeight) : 1;
    const transition = drag.isDragging ? 'none' : undefined;

    return {
        sheetRef,
        handleProps: {
            onPointerDown,
            onPointerMove,
            onPointerUp: event => finish(event, false),
            onPointerCancel: event => finish(event, true),
        },
        sheetStyle: drag.offset ? { transform: `translateY(${drag.offset}px)`, transition } : {},
        overlayStyle: fade < 1 ? { opacity: fade, transition } : {},
    };
};

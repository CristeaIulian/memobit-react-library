import { RefObject, UIEvent, useCallback, useLayoutEffect, useRef } from 'react';

// Per key, for as long as the app runs: each page mounts its own shell, so the column would otherwise start at the top again.
const positions = new Map<string, number>();

/** Keeps a scrolling column where the user left it when the next page mounts a new one. */
export const useRememberedScroll = <T extends HTMLElement>(key: string): { ref: RefObject<T | null>; onScroll: (event: UIEvent<T>) => void } => {
    const ref = useRef<T>(null);

    useLayoutEffect(() => {
        const saved = positions.get(key);
        if (ref.current && saved !== undefined) ref.current.scrollTop = saved;
    }, [key]);

    const onScroll = useCallback((event: UIEvent<T>) => positions.set(key, event.currentTarget.scrollTop), [key]);

    return { ref, onScroll };
};

import { useCallback, useEffect, useRef } from 'react';

/**
 * Keeps the browser from scrolling the page to "make up" for cards appearing or going (scroll anchoring). Its
 * anchor can be something below the pile, and then opening the pile throws the page to the end of the cards.
 * `hold` before the change; `release` after it lets go once the new layout has been drawn.
 */
export const useScrollHold = () => {
    const frameRef = useRef(0);

    const hold = useCallback(() => {
        cancelAnimationFrame(frameRef.current);
        document.documentElement.style.setProperty('overflow-anchor', 'none');
    }, []);

    const release = useCallback(() => {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = requestAnimationFrame(() => {
            frameRef.current = requestAnimationFrame(() => document.documentElement.style.removeProperty('overflow-anchor'));
        });
    }, []);

    useEffect(
        () => () => {
            cancelAnimationFrame(frameRef.current);
            document.documentElement.style.removeProperty('overflow-anchor');
        },
        []
    );

    return { hold, release };
};

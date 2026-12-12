import { useEffect, useState } from 'react';

// Scroll steps smaller than this are ignored, so a jittery finger doesn't make the buttons flicker
const MIN_SCROLL_DELTA = 8;

/**
 * True while the user is scrolling down, false again once they scroll up or reach the top.
 * Floating buttons use it to get out of the way of the rows passing under them. Off when `enabled` is false.
 */
export const useHideOnScrollDown = (enabled: boolean, scrollContainer?: HTMLElement | null): boolean => {
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
        if (!enabled) {
            setHidden(false);
            return;
        }

        const target = scrollContainer ?? window;
        const getScrollY = () => (scrollContainer ? scrollContainer.scrollTop : window.scrollY);
        let lastY = getScrollY();

        const handleScroll = () => {
            const y = getScrollY();

            if (y <= 0) {
                setHidden(false);
                lastY = 0;
                return;
            }

            const delta = y - lastY;
            if (Math.abs(delta) < MIN_SCROLL_DELTA) return;

            setHidden(delta > 0);
            lastY = y;
        };

        target.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            target.removeEventListener('scroll', handleScroll);
        };
    }, [enabled, scrollContainer]);

    return hidden;
};

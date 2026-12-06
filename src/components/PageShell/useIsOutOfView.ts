import { useCallback, useEffect, useState } from 'react';

/**
 * Whether an element has left the viewport, as when the page has scrolled past it. Returns a ref to
 * put on the element; until it is set, the element counts as in view.
 */
export const useIsOutOfView = <T extends Element>(): [(element: T | null) => void, boolean] => {
    const [element, setElement] = useState<T | null>(null);
    const [isOutOfView, setIsOutOfView] = useState(false);

    useEffect(() => {
        if (!element) {
            setIsOutOfView(false);
            return;
        }

        const observer = new IntersectionObserver(([entry]) => setIsOutOfView(!entry.isIntersecting));
        observer.observe(element);

        return () => observer.disconnect();
    }, [element]);

    const ref = useCallback((node: T | null) => setElement(node), []);

    return [ref, isOutOfView];
};

/**
 * Plays an element's closing animation. Call it from the element's ref cleanup (see `useExitAnimation`), while it is still in the
 * document. `leavingClass` starts a CSS animation on the element itself; the element is gone for good once that ends.
 *
 * It animates the removed element itself, put back for the length of the animation. Keeping it rendered instead would
 * miss the callers that unmount it, and would show an empty body for those that clear their data on closing.
 */
export const playExitAnimation = (element: HTMLElement, leavingClass: string): void => {
    const nextSibling = element.nextSibling;
    const isFixed = getComputedStyle(element).position === 'fixed';
    const ancestors: HTMLElement[] = [];
    for (let parent = element.parentElement; parent; parent = parent.parentElement) ancestors.push(parent);

    // An element loses its scroll position when it leaves the document.
    const scrolled = [...element.querySelectorAll('*')]
        .filter(child => child.scrollTop !== 0 || child.scrollLeft !== 0)
        .map(child => ({ child, left: child.scrollLeft, top: child.scrollTop }));

    // Runs once React has finished this change, before the browser paints it.
    queueMicrotask(() => {
        // Still there: StrictMode only rehearsed the unmount, or an enclosing modal or drawer is leaving with this one inside.
        if (element.isConnected) return;

        // The parent may have been removed too, such as a drawer that closes along with its dialog.
        // Only an element fixed to the screen looks the same from further up; any other would land somewhere else.
        const host = (isFixed ? ancestors : ancestors.slice(0, 1)).find(ancestor => ancestor.isConnected);
        if (!host) return;

        element.inert = true;
        element.classList.add(leavingClass);
        host.insertBefore(element, nextSibling?.parentNode === host ? nextSibling : null);
        scrolled.forEach(({ child, left, top }) => child.scrollTo({ left, top, behavior: 'instant' }));

        void Promise.allSettled(element.getAnimations().map(animation => animation.finished)).then(() => element.remove());
    });
};

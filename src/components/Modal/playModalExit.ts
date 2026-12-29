const LEAVING_CLASS = 'modal-overlay--leaving';

/**
 * Fades a closed modal out. Call it as React detaches the overlay, while the overlay is still in the document.
 *
 * It animates the removed element itself, put back for the length of the fade. Keeping the modal rendered instead
 * would miss the callers that unmount it, and would show an empty body for those that clear their data on closing.
 */
export const playModalExit = (overlay: HTMLElement): void => {
    const nextSibling = overlay.nextSibling;
    const ancestors: HTMLElement[] = [];
    for (let parent = overlay.parentElement; parent; parent = parent.parentElement) ancestors.push(parent);

    // An element loses its scroll position when it leaves the document.
    const scrolled = [...overlay.querySelectorAll('*')]
        .filter(element => element.scrollTop !== 0 || element.scrollLeft !== 0)
        .map(element => ({ element, left: element.scrollLeft, top: element.scrollTop }));

    // Runs once React has finished this change, before the browser paints it.
    queueMicrotask(() => {
        // Still there: StrictMode only rehearsed the unmount, or an enclosing modal is leaving with this one inside.
        if (overlay.isConnected) return;

        // The parent may have been removed too, such as a drawer that closes along with its dialog.
        const host = ancestors.find(ancestor => ancestor.isConnected);
        if (!host) return;

        overlay.inert = true;
        overlay.classList.add(LEAVING_CLASS);
        host.insertBefore(overlay, nextSibling?.parentNode === host ? nextSibling : null);
        scrolled.forEach(({ element, left, top }) => element.scrollTo({ left, top, behavior: 'instant' }));

        void Promise.allSettled(overlay.getAnimations().map(animation => animation.finished)).then(() => overlay.remove());
    });
};

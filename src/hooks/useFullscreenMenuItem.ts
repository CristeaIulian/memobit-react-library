import { useEffect, useState } from 'react';

import { logger } from '@memobit/core';

import type { MenuHamburgerItem } from '../components/MenuHamburger';
import { libMessages } from '../contexts/LanguageContext/libMessages';

import { useMessages } from './useLanguage';

export interface AppFullscreenOptions {
    /** Full screen from the first tap when the app is installed, until switched off in the menu. Without it, it starts off. */
    isDefault?: boolean;
    /** Holds the screen upright while in full screen; Chrome on Android allows that lock only there. */
    keepPortrait?: boolean;
}

const INSTALLED_QUERY = '(display-mode: standalone), (display-mode: fullscreen)';

const storageKey = (appName: string) => `app-fullscreen:${appName}`;

/** Phones and tablets that allow it. A computer has its own key for it, and iPhones have no full screen for pages. */
const canGoFullscreen = (): boolean => document.fullscreenEnabled && window.matchMedia('(pointer: coarse)').matches;

const readIsOn = (appName: string, isDefault: boolean): boolean => {
    try {
        const saved = localStorage.getItem(storageKey(appName));
        if (saved !== null) return saved === 'true';
    } catch {
        // Storage off: the app's default applies.
    }
    return isDefault && window.matchMedia(INSTALLED_QUERY).matches;
};

const saveIsOn = (appName: string, isOn: boolean) => {
    try {
        localStorage.setItem(storageKey(appName), String(isOn));
    } catch {
        // Storage off or full: the choice just isn't remembered.
    }
};

const lockPortrait = async () => {
    try {
        await screen.orientation.lock('portrait');
    } catch (error) {
        logger.warn('The portrait lock was refused', { reason: error instanceof Error ? error.name : 'unknown' });
    }
};

const enterFullscreen = async (keepPortrait: boolean) => {
    if (document.fullscreenElement) return;
    try {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
        // The tap was already used for something else, such as the photo picker: the next one tries again.
        return;
    }
    if (keepPortrait) await lockPortrait();
};

/**
 * The menu entry that turns full screen on or off, remembered per app; undefined where it can't work. A page may
 * enter full screen only on a tap, so while it is on, the first tap after opening the app does it, and so does the
 * next one after it was left (the back gesture, a photo being picked).
 */
export const useFullscreenMenuItem = (
    appName: string,
    { isDefault = false, keepPortrait = false }: AppFullscreenOptions = {}
): MenuHamburgerItem | undefined => {
    const t = useMessages(libMessages);
    const [isSupported] = useState(canGoFullscreen);
    const [isOn, setIsOn] = useState(() => isSupported && readIsOn(appName, isDefault));

    useEffect(() => {
        if (!isOn) return;

        let isStopped = false;
        // After the tap did its own work: full screen uses the tap up, and a photo picker would then not open.
        const handleClick = () =>
            window.setTimeout(() => {
                if (!isStopped) void enterFullscreen(keepPortrait);
            });
        const handleVisibility = () => {
            if (keepPortrait && document.visibilityState === 'visible' && document.fullscreenElement) void lockPortrait();
        };

        document.addEventListener('click', handleClick);
        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
            isStopped = true;
            document.removeEventListener('click', handleClick);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [isOn, keepPortrait]);

    if (!isSupported) return undefined;

    const toggle = () => {
        const next = !isOn;
        saveIsOn(appName, next);
        setIsOn(next);
        if (next) {
            void enterFullscreen(keepPortrait);
        } else if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => undefined);
        }
    };

    return { label: isOn ? t.fullscreenExit : t.fullscreenEnter, icon: isOn ? 'shrink' : 'enlarge', onClick: toggle, isActive: false };
};

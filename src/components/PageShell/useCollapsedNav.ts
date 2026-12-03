import { useCallback, useState } from 'react';

const collapsedKey = (appName: string) => `page-shell-nav-collapsed:${appName}`;

const readCollapsed = (appName: string | undefined): boolean => {
    if (!appName) return false;
    try {
        return localStorage.getItem(collapsedKey(appName)) === 'true';
    } catch {
        return false;
    }
};

const saveCollapsed = (appName: string | undefined, isCollapsed: boolean) => {
    if (!appName) return;
    try {
        localStorage.setItem(collapsedKey(appName), String(isCollapsed));
    } catch {
        // Storage off or full: the choice just isn't remembered.
    }
};

/** Whether the desktop side column is shrunk to the tablet's icon rail, remembered per app across pages and reloads. */
export const useCollapsedNav = (appName: string | undefined): { isCollapsed: boolean; toggle: () => void } => {
    const [isCollapsed, setIsCollapsed] = useState(() => readCollapsed(appName));

    const toggle = useCallback(() => {
        saveCollapsed(appName, !isCollapsed);
        setIsCollapsed(!isCollapsed);
    }, [appName, isCollapsed]);

    return { isCollapsed, toggle };
};

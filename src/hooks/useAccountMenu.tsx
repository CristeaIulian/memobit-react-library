import { type ComponentType, type ReactElement, useState } from 'react';

import { ChangePasswordModal } from '../components/Auth/ChangePasswordModal';
import { WatchLinkModal } from '../components/Auth/WatchLinkModal';
import { DevSyncModal } from '../components/DevSyncModal';
import type { MenuHamburgerItem } from '../components/MenuHamburger';
import { ThemeSettings } from '../components/ThemeSettings';
import { libMessages } from '../contexts/LanguageContext/libMessages';

import { useAuth } from './useAuth';
import { useMessages } from './useLanguage';

interface AccountMenuModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export interface UseAccountMenuOptions {
    // Shown in ThemeSettings' "For <app>" recommended filter.
    appName: string;
    // Pass MfaSetupModal from '@memobit/libs/mfa' to offer two-factor setup. It is injected
    // rather than imported so the main bundle never pulls in its QR-code dependency.
    mfaModal?: ComponentType<AccountMenuModalProps>;
    // Adds "Link a watch" for apps with a Garmin watch companion. The app must route the
    // framework's watch/* endpoints (memobit-framework README, "Watch pairing").
    watchLink?: boolean;
    // Adds "Pull prod data", which copies this app's prod tables into the local database.
    // Pass import.meta.env.DEV so it never shows on prod; the framework routes devSync/*
    // only when APP_ENV is development (memobit-framework README, "Prod data sync").
    devSync?: boolean;
    themeLabel?: string;
    loginPath?: string;
}

export interface UseAccountMenuReturn {
    themeItem: MenuHamburgerItem;
    // Change Password, Two-factor (when enabled) and Logout.
    accountItems: MenuHamburgerItem[];
    // themeItem followed by accountItems — what most toolbars append after their nav items.
    items: MenuHamburgerItem[];
    // The modals the items open; render once next to the toolbar.
    modals: ReactElement;
}

export const useAccountMenu = ({
    appName,
    mfaModal: MfaModal,
    watchLink = false,
    devSync = false,
    themeLabel,
    loginPath = '/login',
}: UseAccountMenuOptions): UseAccountMenuReturn => {
    const t = useMessages(libMessages);
    const { user, logout } = useAuth();
    const [isThemeOpen, setIsThemeOpen] = useState(false);
    const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
    const [isMfaOpen, setIsMfaOpen] = useState(false);
    const [isWatchLinkOpen, setIsWatchLinkOpen] = useState(false);
    const [isDevSyncOpen, setIsDevSyncOpen] = useState(false);
    const showWatchLink = watchLink && Boolean(user);
    const showDevSync = devSync && Boolean(user);

    const handleLogout = async () => {
        await logout();
        window.location.href = loginPath;
    };

    const themeItem: MenuHamburgerItem = {
        label: themeLabel ?? t.accountTheme,
        icon: 'theme-picker',
        onClick: () => setIsThemeOpen(true),
        isActive: false,
        separator: true,
    };

    const accountItems: MenuHamburgerItem[] = [
        { label: t.accountChangePassword, icon: 'lock', onClick: () => setIsChangePasswordOpen(true), isActive: false },
        ...(MfaModal ? [{ label: t.accountTwoFactor, icon: 'key', onClick: () => setIsMfaOpen(true), isActive: false } satisfies MenuHamburgerItem] : []),
        ...(showWatchLink
            ? [{ label: t.accountLinkWatch, icon: 'link', onClick: () => setIsWatchLinkOpen(true), isActive: false } satisfies MenuHamburgerItem]
            : []),
        ...(showDevSync
            ? [{ label: t.accountPullProd, icon: 'synchronize', onClick: () => setIsDevSyncOpen(true), isActive: false } satisfies MenuHamburgerItem]
            : []),
        { label: t.accountLogout(user?.username ?? ''), icon: 'logout', onClick: handleLogout, isActive: false },
    ];

    const modals = (
        <>
            <ThemeSettings isOpen={isThemeOpen} onClose={() => setIsThemeOpen(false)} currentApp={appName} />
            <ChangePasswordModal isOpen={isChangePasswordOpen} onClose={() => setIsChangePasswordOpen(false)} />
            {MfaModal && <MfaModal isOpen={isMfaOpen} onClose={() => setIsMfaOpen(false)} />}
            {showWatchLink && <WatchLinkModal isOpen={isWatchLinkOpen} onClose={() => setIsWatchLinkOpen(false)} />}
            {showDevSync && <DevSyncModal isOpen={isDevSyncOpen} onClose={() => setIsDevSyncOpen(false)} />}
        </>
    );

    return { themeItem, accountItems, items: [themeItem, ...accountItems], modals };
};

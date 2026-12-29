import { FC, useMemo, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useAccountMenu, UseAccountMenuOptions } from '../../hooks/useAccountMenu';
import { useFullscreenMenuItem } from '../../hooks/useFullscreenMenuItem';
import { useMessages } from '../../hooks/useLanguage';
import { MenuHamburgerItem } from '../MenuHamburger';
import { ThemeSettings } from '../ThemeSettings';

import { AppFrameProps, AppFrameTheme } from './PageShell.types';
import { AppFrameContext } from './useAppFrame';

type PlainAppFrameProps = Omit<AppFrameProps, 'account' | 'theme' | 'fullscreen'>;

interface FullscreenEntry {
    /** The full screen entry, where the device allows it: listed right after the theme. */
    displayItems: MenuHamburgerItem[];
}

const PlainAppFrame: FC<PlainAppFrameProps> = ({ app, nav, navOptions, menuItems, status, children }) => {
    const value = useMemo(() => ({ app, nav, navOptions, menuItems, status }), [app, nav, navOptions, menuItems, status]);
    return <AppFrameContext.Provider value={value}>{children}</AppFrameContext.Provider>;
};

// A separate component so the account hook runs only for apps that ask for the account menu.
const AccountAppFrame: FC<PlainAppFrameProps & FullscreenEntry & { account: UseAccountMenuOptions }> = ({
    account,
    displayItems,
    menuItems = [],
    children,
    ...rest
}) => {
    const accountMenu = useAccountMenu(account);
    return (
        <PlainAppFrame {...rest} menuItems={[...menuItems, accountMenu.themeItem, ...displayItems, ...accountMenu.accountItems]}>
            {children}
            {accountMenu.modals}
        </PlainAppFrame>
    );
};

// For apps without sign-in, which have no account menu to carry the Theme entry.
const ThemeAppFrame: FC<PlainAppFrameProps & FullscreenEntry & { theme: AppFrameTheme }> = ({ theme, displayItems, menuItems = [], children, ...rest }) => {
    const t = useMessages(libMessages);
    const [isThemeOpen, setIsThemeOpen] = useState(false);
    const themeItem = {
        label: theme.label ?? t.accountTheme,
        icon: 'theme-picker' as const,
        onClick: () => setIsThemeOpen(true),
        isActive: false,
        separator: true,
    };

    return (
        <PlainAppFrame {...rest} menuItems={[...menuItems, themeItem, ...displayItems]}>
            {children}
            <ThemeSettings isOpen={isThemeOpen} onClose={() => setIsThemeOpen(false)} currentApp={theme.appName} />
        </PlainAppFrame>
    );
};

/** Set once per app: its name, logo and app-wide menu. Every PageShell inside it shows them in the right place for the device. */
export const AppFrame: FC<AppFrameProps> = ({ account, theme, fullscreen, menuItems, ...props }) => {
    const fullscreenItem = useFullscreenMenuItem(props.app.name, fullscreen);
    const displayItems = fullscreenItem ? [fullscreenItem] : [];

    if (account) return <AccountAppFrame account={account} displayItems={displayItems} menuItems={menuItems} {...props} />;
    if (theme) return <ThemeAppFrame theme={theme} displayItems={displayItems} menuItems={menuItems} {...props} />;
    return <PlainAppFrame {...props} menuItems={fullscreenItem ? [...(menuItems ?? []), fullscreenItem] : menuItems} />;
};

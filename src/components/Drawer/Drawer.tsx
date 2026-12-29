import React, { useCallback, useEffect, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { playExitAnimation } from '../../helpers/playExitAnimation';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { useMessages } from '../../hooks/useLanguage';
import { Button, type ButtonProps, type ExternalButtonConfig } from '../Button';
import { Icon, IconName } from '../Icon';
import { Tooltip } from '../Tooltip';

import { useSheetDrag } from './useSheetDrag';

import './Drawer.scss';

export type DrawerPosition = 'left' | 'right' | 'bottom';

const DRAWER_BASE_Z_INDEX = 1000;

/** Incremented each time a drawer opens so the most recently opened drawer stacks on top. */
let drawerStackCounter = 0;

/** The stack indices currently on screen, in the order they opened. */
const openDrawers: number[] = [];

const attachOverlay = (overlay: HTMLDivElement | null) => {
    if (!overlay) return;
    return () => playExitAnimation(overlay, 'drawer-overlay--leaving');
};

export interface DrawerHeaderAction {
    id: string;
    label?: string;
    icon?: IconName;
    emojiIcon?: string;
    title?: string;
    variant?: ButtonProps['variant'];
    size?: ButtonProps['size'];
    disabled?: boolean;
    onClick?: ButtonProps['onClick'];
}

export interface DrawerProps {
    isOpen: boolean;
    onClose: () => void;
    /**
     * The edge it slides in from. `bottom` makes it a sheet: a grab handle, rounded top corners,
     * as tall as its content up to most of the screen, as wide as `width` allows (centred).
     */
    position?: DrawerPosition;
    /** CSS width for the drawer. Accepts any CSS length or expression. */
    width?: string;
    /** Optional CSS max-width for responsive drawers. */
    maxWidth?: string | number;
    margin?: string | number;
    borderRadius?: string | number;
    shadow?: string;
    children: React.ReactNode;
    /** Usually text; a node lets the header carry the subject itself, such as a mark and a name. */
    title?: React.ReactNode;
    icon?: IconName;
    className?: string;
    showOverlay?: boolean;
    /** When false, the drawer does not lock body scroll — use for persistent side panels. */
    lockScroll?: boolean;
    /** When true, the header close (×) button is not rendered — use for persistent panels. */
    hideClose?: boolean;
    actions?: DrawerHeaderAction[];
    /** Optional back action rendered on the LEFT side of the header — typically a navigation affordance. */
    onBack?: () => void;
    /** Tooltip for the back button. */
    backLabel?: string;
    primary?: ExternalButtonConfig;
    secondary?: ExternalButtonConfig;
    footer?: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
    isOpen,
    onClose,
    position = 'left',
    width = '320px',
    maxWidth = 'none',
    margin = 0,
    borderRadius = 0,
    shadow = 'none',
    children,
    title,
    icon,
    className = '',
    showOverlay = true,
    lockScroll = true,
    hideClose = false,
    actions = [],
    onBack,
    backLabel,
    primary,
    secondary,
    footer,
}) => {
    const t = useMessages(libMessages);
    useBodyScrollLock(isOpen && lockScroll);

    const [stackIndex, setStackIndex] = useState(0);
    // A bottom sheet closes the way a phone's do: pulled down by its top.
    const isSheet = position === 'bottom';
    const sheetDrag = useSheetDrag(isSheet, onClose);
    const { sheetRef } = sheetDrag;
    const attachDrawer = useCallback(
        (drawer: HTMLDivElement | null) => {
            if (!drawer) return;
            sheetRef.current = drawer;

            return () => {
                sheetRef.current = null;
                playExitAnimation(drawer, 'drawer--leaving');
            };
        },
        [sheetRef]
    );
    const dragHandle = isSheet ? sheetDrag.handleProps : {};

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        drawerStackCounter += 1;
        const index = drawerStackCounter;
        setStackIndex(index);
        openDrawers.push(index);

        return () => {
            const at = openDrawers.indexOf(index);
            if (at !== -1) {
                openDrawers.splice(at, 1);
            }
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handleEscape = (event: KeyboardEvent) => {
            // Only the drawer on top answers. Every open drawer listens on the document, so
            // without this one Escape collapsed a whole stack at once — a task opened from a
            // day agenda took the agenda down with it instead of stepping back to the list.
            if (event.key !== 'Escape' || openDrawers[openDrawers.length - 1] !== stackIndex) {
                return;
            }
            onClose();
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose, stackIndex]);

    if (!isOpen) {
        return null;
    }

    const formatCssValue = (value: string | number): string => (typeof value === 'number' ? `${value}px` : value);
    const overlayZIndex = DRAWER_BASE_Z_INDEX + stackIndex * 2;
    const drawerStyle = {
        '--drawer-width': width,
        '--drawer-max-width': formatCssValue(maxWidth),
        '--drawer-margin': formatCssValue(margin),
        '--drawer-border-radius': formatCssValue(borderRadius),
        '--drawer-shadow': shadow,
        zIndex: overlayZIndex + 1,
        ...sheetDrag.sheetStyle,
    } as React.CSSProperties;
    const hasFooter = footer || primary || secondary;

    return (
        <>
            {showOverlay && (
                <div ref={attachOverlay} className="drawer-overlay" onClick={onClose} style={{ zIndex: overlayZIndex, ...sheetDrag.overlayStyle }} />
            )}
            <div ref={attachDrawer} className={`drawer drawer--${position} ${className}`} style={drawerStyle}>
                {isSheet && <span className="drawer__grab" {...dragHandle} />}
                <div className="drawer__header" {...dragHandle}>
                    {onBack && (
                        <Tooltip title={backLabel ?? t.back} position="bottom">
                            <Button className="drawer__back" onClick={onBack} size="small" variant="ghost" icon="arrow-left" />
                        </Tooltip>
                    )}
                    {(title || icon) && (
                        <h2 className="drawer__title">
                            {icon && <Icon name={icon} />}
                            {title && <span className="drawer__title-text">{title}</span>}
                        </h2>
                    )}
                    {actions.length > 0 && (
                        <div className="drawer__header-actions">
                            {actions.map(action => {
                                const button = (
                                    <Button
                                        disabled={action.disabled}
                                        onClick={action.onClick}
                                        icon={action.icon}
                                        emojiIcon={action.emojiIcon}
                                        size={action.size ?? 'small'}
                                        variant={action.variant ?? 'ghost'}
                                    >
                                        {action.label}
                                    </Button>
                                );
                                const tooltipText = action.title ?? action.label;

                                return tooltipText ? (
                                    <Tooltip key={action.id} title={tooltipText} position="bottom">
                                        {button}
                                    </Tooltip>
                                ) : (
                                    <React.Fragment key={action.id}>{button}</React.Fragment>
                                );
                            })}
                        </div>
                    )}
                    {!hideClose && (
                        <Tooltip title={t.closeDrawer}>
                            <Button className="drawer__close" icon="clear" onClick={onClose} size="medium" variant="ghost" />
                        </Tooltip>
                    )}
                </div>
                <div className="drawer__content">{children}</div>
                {hasFooter && (
                    <div className="drawer__footer">
                        {footer && <div className="drawer__footer-content">{footer}</div>}
                        {(primary || secondary) && (
                            <div className="drawer__footer-actions">
                                {secondary && (
                                    <Button
                                        variant={secondary.variant || 'default'}
                                        icon={secondary.icon}
                                        disabled={secondary.disabled}
                                        onClick={secondary.onClick}
                                    >
                                        {secondary.text}
                                    </Button>
                                )}
                                {primary && (
                                    <Button variant={primary.variant || 'info'} icon={primary.icon} disabled={primary.disabled} onClick={primary.onClick}>
                                        {primary.text}
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
};

import { CSSProperties, FC, ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { createPortal } from 'react-dom';

import { useExitAnimation } from '../../hooks/useExitAnimation';

import './Popover.scss';

type Placement = 'top' | 'bottom' | 'left' | 'right' | 'auto';

interface Position {
    top: number;
    left: number;
    placement: Exclude<Placement, 'auto'>;
    /** Distance along the popover's edge where the arrow should sit, in px. */
    arrowOffset: number | null;
}

interface PopoverProps {
    /** Popover content */
    children: ReactNode;
    /** Whether the popover is visible */
    visible: boolean;
    /** Function to close the popover */
    onClose: () => void;
    /** Reference to the trigger element */
    anchorEl: HTMLElement | null;
    /** Offset from the anchor element */
    offset?: number;
    /** Preferred placement of the popover (defaults to 'auto' which picks the best position) */
    placement?: Placement;
}

const VIEWPORT_MARGIN = 20;
/** Keeps the arrow off the popover's rounded corners, where it would have no body behind it. */
const ARROW_EDGE_MARGIN = 16;
const DEFAULT_OFFSET = 8;

export const Popover: FC<PopoverProps> = ({ children, visible, onClose, anchorEl, offset = DEFAULT_OFFSET, placement = 'auto' }) => {
    const popoverRef = useRef<HTMLDivElement>(null);
    const attachPopover = useExitAnimation('simple-popover--leaving', popoverRef);
    const animationFrameRef = useRef<number | null>(null);
    const [position, setPosition] = useState<Position>({
        top: 0,
        left: 0,
        placement: 'bottom',
        arrowOffset: null,
    });

    // Calculate position
    const updatePosition = useCallback(() => {
        if (!anchorEl || !popoverRef.current || !visible) return;

        const anchorRect = anchorEl.getBoundingClientRect();
        // Layout size, not getBoundingClientRect(): this runs during the enter animation,
        // whose scale(0.95) would make the popover measure ~5% small and land on its anchor.
        const popoverRect = { width: popoverRef.current.offsetWidth, height: popoverRef.current.offsetHeight };
        const viewport = {
            width: window.innerWidth,
            height: window.innerHeight,
        };

        // Helper to check if a position fits in viewport
        const fitsInViewport = (top: number, left: number): boolean => {
            return (
                top >= VIEWPORT_MARGIN &&
                left >= VIEWPORT_MARGIN &&
                top + popoverRect.height <= viewport.height - VIEWPORT_MARGIN &&
                left + popoverRect.width <= viewport.width - VIEWPORT_MARGIN
            );
        };

        // Calculate positions for each placement
        const positions: Record<Exclude<Placement, 'auto'>, { top: number; left: number }> = {
            bottom: {
                top: anchorRect.bottom + offset,
                left: anchorRect.left + (anchorRect.width - popoverRect.width) / 2,
            },
            top: {
                top: anchorRect.top - popoverRect.height - offset,
                left: anchorRect.left + (anchorRect.width - popoverRect.width) / 2,
            },
            left: {
                top: anchorRect.top + (anchorRect.height - popoverRect.height) / 2,
                left: anchorRect.left - popoverRect.width - offset,
            },
            right: {
                top: anchorRect.top + (anchorRect.height - popoverRect.height) / 2,
                left: anchorRect.right + offset,
            },
        };

        // When no side has room, the popover has to overlap its anchor somewhere: take
        // whichever of above/below has more space, and let the clamping below pull it on-screen.
        const roomierVerticalSide: Exclude<Placement, 'auto'> = anchorRect.top > viewport.height - anchorRect.bottom ? 'top' : 'bottom';

        // Determine final placement
        let finalPlacement: Exclude<Placement, 'auto'>;
        let fits = true;

        if (placement === 'auto') {
            // Try placements in order of preference
            const preferenceOrder: Array<Exclude<Placement, 'auto'>> = ['bottom', 'top', 'right', 'left'];
            const fitting = preferenceOrder.find(p => {
                const pos = positions[p];
                return fitsInViewport(pos.top, pos.left);
            });
            fits = fitting !== undefined;
            finalPlacement = fitting ?? roomierVerticalSide;
        } else {
            // Use specified placement, fallback to auto if doesn't fit
            const preferredPos = positions[placement];
            if (fitsInViewport(preferredPos.top, preferredPos.left)) {
                finalPlacement = placement;
            } else {
                // Fallback to best available position
                const fallbackOrder = (['bottom', 'top', 'right', 'left'] as Array<Exclude<Placement, 'auto'>>).filter(p => p !== placement);
                const fitting = fallbackOrder.find(p => {
                    const pos = positions[p];
                    return fitsInViewport(pos.top, pos.left);
                });
                fits = fitting !== undefined;
                finalPlacement = fitting ?? (placement === 'top' || placement === 'bottom' ? roomierVerticalSide : placement);
            }
        }
        let { top, left } = positions[finalPlacement];

        // Keep the popover inside the viewport. When it is larger than the viewport, the
        // start edge wins so its beginning stays readable.
        const clamp = (value: number, size: number, viewportSize: number) => Math.max(VIEWPORT_MARGIN, Math.min(value, viewportSize - size - VIEWPORT_MARGIN));
        const isVertical = finalPlacement === 'top' || finalPlacement === 'bottom';

        if (isVertical) {
            left = clamp(left, popoverRect.width, viewport.width);
            if (!fits) top = clamp(top, popoverRect.height, viewport.height);
        } else {
            top = clamp(top, popoverRect.height, viewport.height);
        }

        // The popover gets clamped to the viewport above, which slides it away from the
        // anchor without the arrow following — so the arrow ends up pointing at nothing.
        // Aim it at the anchor's centre instead, kept far enough from the corners that it
        // still has a body behind it.
        const anchorCentre = isVertical ? anchorRect.left + anchorRect.width / 2 - left : anchorRect.top + anchorRect.height / 2 - top;
        const span = isVertical ? popoverRect.width : popoverRect.height;
        const arrowOffset = Math.min(Math.max(anchorCentre, ARROW_EDGE_MARGIN), span - ARROW_EDGE_MARGIN);

        setPosition({ top, left, placement: finalPlacement, arrowOffset });
    }, [anchorEl, visible, offset, placement]);

    useEffect(() => {
        if (visible) {
            animationFrameRef.current = requestAnimationFrame(updatePosition);
        }

        return () => {
            if (animationFrameRef.current !== null) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [visible, updatePosition]);

    useEffect(() => {
        if (!visible) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && anchorEl && !popoverRef.current.contains(event.target as Node) && !anchorEl.contains(event.target as Node)) {
                onClose();
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        window.addEventListener('resize', updatePosition);
        // Capture-phase scroll listener so we reposition when ANY scrollable
        // ancestor scrolls, not just the window. Without `true`, scroll events
        // from inner containers don't bubble and the popover detaches from
        // the anchor.
        window.addEventListener('scroll', updatePosition, true);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition, true);
        };
    }, [visible, onClose, anchorEl, updatePosition]);

    if (!visible || !anchorEl) return null;

    const content = (
        <div
            ref={attachPopover}
            className={`simple-popover simple-popover--${position.placement}`}
            style={{
                position: 'fixed',
                top: position.top,
                left: position.left,
                zIndex: 9999,
            }}
        >
            <div
                className="simple-popover__arrow"
                style={position.arrowOffset === null ? undefined : ({ '--popover-arrow-position': `${position.arrowOffset}px` } as CSSProperties)}
            />
            <div className="simple-popover__content">{children}</div>
        </div>
    );

    return createPortal(content, document.body);
};

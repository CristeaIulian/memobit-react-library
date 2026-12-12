import { FC, useCallback, useEffect, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useHideOnScrollDown } from '../../hooks/useHideOnScrollDown';
import { useMessages } from '../../hooks/useLanguage';
import { Icon } from '../Icon';
import { Tooltip } from '../Tooltip';

import './ScrollToTop.scss';

interface ScrollToTopProps {
    scrollContainer?: HTMLElement | null;
    scrollThreshold?: number;
    className?: string;
}

export const ScrollToTop: FC<ScrollToTopProps> = ({ scrollContainer, scrollThreshold = 200, className }) => {
    const t = useMessages(libMessages);
    const [visible, setVisible] = useState(false);
    const { isMobile } = useBreakpoint();
    // On a phone it steps aside while the list scrolls down, so it never sits over a row's buttons
    const hidden = useHideOnScrollDown(isMobile, scrollContainer);

    useEffect(() => {
        const target = scrollContainer ?? window;

        const handleScroll = () => {
            const scrollY = scrollContainer ? scrollContainer.scrollTop : window.scrollY;
            setVisible(scrollY > scrollThreshold);
        };

        target.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            target.removeEventListener('scroll', handleScroll);
        };
    }, [scrollContainer, scrollThreshold]);

    const scrollToTop = useCallback(() => {
        if (scrollContainer) {
            scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [scrollContainer]);

    if (!visible) {
        return null;
    }

    return (
        <Tooltip title={t.scrollToTop}>
            <button className={['scroll-to-top', hidden ? 'scroll-to-top--hidden' : '', className ?? ''].filter(Boolean).join(' ')} onClick={scrollToTop}>
                <Icon name="arrow-up" size="lg" />
            </button>
        </Tooltip>
    );
};

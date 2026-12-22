import { AnimationEvent, Children, FC, isValidElement, ReactNode, useLayoutEffect, useRef, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { Icon, IconName } from '../Icon';

import { useScrollHold } from './useScrollHold';

import './CardPile.scss';

export interface CardPileProps {
    /** The cards in the pile, one child each. Give them keys. */
    children: ReactNode;
    className?: string;
    /** The button under the last card. Defaults to "Close". */
    closeLabel?: string;
    /** Starts with the cards laid out, without the burst. */
    defaultOpen?: boolean;
    /** Muted text after the title, e.g. "7 people". */
    hint?: ReactNode;
    icon?: IconName;
    onToggle?: (isOpen: boolean) => void;
    /** What the closed pile says about its cards: names, badges. No buttons or links, the whole pile is one button. */
    summary?: ReactNode;
    title: ReactNode;
}

type Phase = 'closed' | 'opening' | 'open' | 'closing';

interface Point {
    x: number;
    y: number;
}

/** Tells each card how far it is from the pile it flies out of, for the burst and its reverse. */
const aimCards = (cards: HTMLElement, pile: Point) => {
    Array.from(cards.children).forEach((card, index) => {
        if (!(card instanceof HTMLElement)) return;
        card.style.setProperty('--card-pile-x', `${pile.x - card.offsetLeft - card.offsetWidth / 2}px`);
        card.style.setProperty('--card-pile-y', `${pile.y - card.offsetTop - card.offsetHeight / 2}px`);
        card.style.setProperty('--card-pile-side', index % 2 === 0 ? '-1' : '1');
        card.style.setProperty('--card-pile-order', `${index}`);
    });
};

/**
 * Cards that belong together, kept as one pile. A tap bursts it open: the cards fly out and settle in a wrapping
 * row as wide as the page; another tap gathers them back. Inside a wrapping flex row it sits like any other card.
 */
export const CardPile: FC<CardPileProps> = ({ children, className = '', closeLabel, defaultOpen = false, hint, icon, onToggle, summary, title }) => {
    const t = useMessages(libMessages);
    const [phase, setPhase] = useState<Phase>(defaultOpen ? 'open' : 'closed');
    const rootRef = useRef<HTMLDivElement>(null);
    const cardsRef = useRef<HTMLDivElement>(null);
    /** The middle of the pile on the screen, when it was tapped. */
    const tappedRef = useRef<Point>({ x: 0, y: 0 });
    /** The same point measured from the cards' box, which scrolling does not move. */
    const pileRef = useRef<Point | null>(null);
    const wasGatheredRef = useRef(false);
    const { hold, release } = useScrollHold();
    const cards = Children.toArray(children);

    useLayoutEffect(() => {
        if (phase === 'opening' && cardsRef.current) {
            const box = cardsRef.current.getBoundingClientRect();
            pileRef.current = { x: tappedRef.current.x - box.left, y: tappedRef.current.y - box.top };
            aimCards(cardsRef.current, pileRef.current);
        }
        // Gathered from the bottom of a long list, the pile would be left above the screen.
        if (phase === 'closed' && wasGatheredRef.current && rootRef.current) {
            wasGatheredRef.current = false;
            if (rootRef.current.getBoundingClientRect().top < 0) rootRef.current.scrollIntoView({ block: 'center' });
        }
        if (phase === 'open' || phase === 'closed') release();
    }, [phase, release]);

    const handleOpen = () => {
        if (rootRef.current) {
            const rect = rootRef.current.getBoundingClientRect();
            tappedRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
        hold();
        setPhase(cards.length > 0 ? 'opening' : 'open');
        onToggle?.(true);
    };

    const handleClose = () => {
        if (phase === 'closing') return;
        if (cardsRef.current) aimCards(cardsRef.current, pileRef.current ?? { x: cardsRef.current.offsetWidth / 2, y: 0 });
        wasGatheredRef.current = true;
        hold();
        setPhase(cards.length > 0 ? 'closing' : 'closed');
        onToggle?.(false);
    };

    const handleAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
        // The cards' own animations bubble up here too; only the last card's flight ends the phase.
        if (event.target !== event.currentTarget.lastElementChild) return;
        if (phase === 'opening') setPhase('open');
        if (phase === 'closing') setPhase('closed');
    };

    const heading = (
        <>
            {icon && <Icon name={icon} className="card-pile__icon" />}
            <span className="card-pile__title">{title}</span>
            <span className="card-pile__hint">{hint}</span>
        </>
    );

    if (phase === 'closed') {
        return (
            <div ref={rootRef} className={`card-pile card-pile--closed ${className}`}>
                <button type="button" className="card-pile__top" onClick={handleOpen}>
                    <span className="card-pile__header">
                        {heading}
                        <Icon name="caret-down" size="sm" />
                    </span>
                    {summary && <span className="card-pile__summary">{summary}</span>}
                </button>
            </div>
        );
    }

    return (
        <div ref={rootRef} className={`card-pile card-pile--${phase} ${className}`}>
            <button type="button" className="card-pile__toggle" onClick={handleClose}>
                {heading}
                <Icon name="caret-up" size="sm" />
            </button>
            <div ref={cardsRef} className="card-pile__cards" onAnimationEnd={handleAnimationEnd}>
                {cards.map((card, index) => (
                    <div key={isValidElement(card) ? card.key : index} className="card-pile__card">
                        {card}
                    </div>
                ))}
            </div>
            <button type="button" className="card-pile__toggle card-pile__toggle--end" onClick={handleClose}>
                {closeLabel ?? t.close}
                <Icon name="caret-up" size="sm" />
            </button>
        </div>
    );
};

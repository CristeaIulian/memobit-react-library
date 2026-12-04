import { FC } from 'react';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { Button, type ButtonVariant } from '../Button';
import { Icon, IconName } from '../Icon';
import { Tooltip } from '../Tooltip';

import './ToggleButtons.scss';

interface ToggleState {
    label: string;
    key: string;
    icon?: IconName;
    description?: string;
}

interface ToggleProps {
    activeVariant?: ButtonVariant;
    onToggleChange: (mode: string) => void;
    state: string;
    /**
     * `buttons`: joined buttons. `cards`: icon cards. `segmented`: equal segments on a track, with one
     * pill that slides to the selected segment, for switching between views (tabs in a sheet).
     */
    layout?: 'buttons' | 'cards' | 'segmented';
    size?: 'small' | 'medium' | 'large';
    states: ToggleState[];
}

export const ToggleButtons: FC<ToggleProps> = ({
    activeVariant = 'warning',
    state,
    onToggleChange,
    states,
    layout = 'buttons',
    size = 'medium',
}: ToggleProps) => {
    const { isAtLeast } = useBreakpoint();

    if (layout === 'segmented') {
        const activeIndex = Math.max(
            0,
            states.findIndex(s => s.key === state)
        );

        return (
            <div className={`toggle-buttons toggle-buttons--segmented toggle-buttons--${size} toggle-buttons--active-${activeVariant}`}>
                <span
                    className="toggle-buttons__pill"
                    style={{ width: `calc((100% - 2 * var(--spacing-4)) / ${states.length})`, transform: `translateX(${activeIndex * 100}%)` }}
                />
                {states.map(s => (
                    <button
                        key={s.key}
                        type="button"
                        className={`toggle-buttons__segment${state === s.key ? ' toggle-buttons__segment--active' : ''}`}
                        onClick={() => onToggleChange(s.key)}
                    >
                        {s.icon && <Icon name={s.icon} size="sm" />}
                        {s.label}
                    </button>
                ))}
            </div>
        );
    }

    if (layout === 'cards') {
        return (
            <div className="toggle-buttons toggle-buttons--cards">
                {states.map(s => {
                    const card = (
                        <button
                            key={s.key}
                            type="button"
                            className={`toggle-buttons__card${state === s.key ? ' toggle-buttons__card--active' : ''}`}
                            onClick={() => onToggleChange(s.key)}
                        >
                            {s.icon && (
                                <span className="toggle-buttons__card-icon">
                                    <Icon name={s.icon} size="xl" />
                                </span>
                            )}
                            <span className="toggle-buttons__card-label">{s.label}</span>
                        </button>
                    );

                    return s.description ? (
                        <Tooltip key={s.key} title={s.description}>
                            {card}
                        </Tooltip>
                    ) : (
                        card
                    );
                })}
            </div>
        );
    }

    return (
        <div className="toggle-buttons">
            {states.map((s, index) => (
                <Button
                    key={`btn-toggle2-${index}-${s.key}`}
                    size={size}
                    variant={state === s.key ? activeVariant : 'default'}
                    icon={s.icon}
                    onClick={() => onToggleChange(s.key)}
                    // Below tablet the label is dropped to save width — but only where an
                    // icon is left to carry the meaning. A state with neither rendered as a
                    // blank pill, which says nothing at all.
                    title={s.icon ? s.label : undefined}
                >
                    {isAtLeast('tablet') || !s.icon ? s.label : ''}
                </Button>
            ))}
        </div>
    );
};

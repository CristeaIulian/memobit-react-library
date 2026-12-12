import React from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { Tooltip } from '../Tooltip';

import './Flag.scss';

interface FlagsProps {
    code: string;
    size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
    className?: string;
}

export const Flag: React.FC<FlagsProps> = ({ code, size = 'md', className = '' }) => {
    const t = useMessages(libMessages);
    // Fallback for unsupported country codes
    if (!code) {
        return (
            <Tooltip title={t.flagUnsupported(code)}>
                <div className={`flags flags--fallback flags--${size} ${className}`}>?</div>
            </Tooltip>
        );
    }

    const flagUrl = `https://flagcdn.com/w80/${code}.png`;
    const flagUrlWebp = `https://flagcdn.com/w80/${code}.webp`;

    return (
        <picture className={`flag flag--${size} ${className}`}>
            <source srcSet={flagUrlWebp} type="image/webp" />
            <Tooltip title={t.flagCountry(code.toUpperCase())}>
                <img
                    src={flagUrl}
                    alt={t.flagAlt(code.toUpperCase())}
                    loading="lazy"
                    onError={e => {
                        // Fallback to PNG if WebP fails
                        const target = e.target as HTMLImageElement;

                        if (target.src !== flagUrl) {
                            target.src = flagUrl;
                        }
                    }}
                />
            </Tooltip>
        </picture>
    );
};

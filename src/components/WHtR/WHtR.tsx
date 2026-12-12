import React from 'react';

import { type LibMessages, libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';

import './WHtR.scss';

type WHtRBand = keyof LibMessages['whtrLabels'];

interface WHtRRange {
    max: number;
    band: WHtRBand;
    color: string;
    percentage: number;
}

interface WHtRProps {
    belly: number;
    height: number;
    isSimplified?: boolean;
    showLabels?: boolean;
    showIndicator?: boolean;
}

const RANGES: WHtRRange[] = [
    { max: 0.4, band: 'underweight', color: '#00BFFF', percentage: 20 },
    { max: 0.5, band: 'healthy', color: '#7ED321', percentage: 25 },
    { max: 0.6, band: 'atRisk', color: '#FFD700', percentage: 25 },
    { max: 0.7, band: 'highRisk', color: '#FF8C00', percentage: 15 },
    { max: 1.0, band: 'veryHigh', color: '#FF4444', percentage: 15 },
];

const getCategoryColor = (whtr: number): string => (RANGES.find(range => whtr <= range.max) ?? RANGES[RANGES.length - 1]).color;

const getIndicatorPosition = (whtr: number): number => {
    const mins = [0, 0.4, 0.5, 0.6, 0.7];
    let current = 0;
    for (let i = 0; i < RANGES.length; i++) {
        const min = mins[i];
        const max = RANGES[i].max;
        if (whtr <= max) {
            return current + ((whtr - min) / (max - min)) * RANGES[i].percentage;
        }
        current += RANGES[i].percentage;
    }
    return 100;
};

export const WHtR: React.FC<WHtRProps> = ({ belly, height, isSimplified = false, showLabels = true, showIndicator = true }) => {
    const t = useMessages(libMessages);
    const whtr = Math.round((belly / height) * 100) / 100;
    const categoryColor = getCategoryColor(whtr);
    const bandLabels = isSimplified ? t.whtrShortLabels : t.whtrLabels;
    const indicatorPosition = getIndicatorPosition(whtr);

    const rangeLabels = ['<0.4', '0.4-0.5', '0.5-0.6', '0.6-0.7', '>0.7'];

    return (
        <div className={`whtr-container ${isSimplified ? 'whtr-container--is-simplified' : ''}`}>
            {showIndicator && (
                <div className="whtr-indicator-section">
                    <div className="whtr-indicator-pointer" style={{ left: `${indicatorPosition}%` }}>
                        <div className="whtr-indicator-value" style={{ color: categoryColor }}>
                            {whtr.toFixed(2)}
                        </div>
                        <div className="whtr-pointer-arrow"></div>
                    </div>
                </div>
            )}

            <div className="whtr-horizontal-bar">
                {RANGES.map((range, index) => (
                    <div key={index} className="whtr-bar-segment" style={{ backgroundColor: range.color, width: `${range.percentage}%` }}>
                        <div className="whtr-range-text">{rangeLabels[index]}</div>
                    </div>
                ))}
            </div>

            {showLabels && (
                <div className="whtr-labels-row">
                    {RANGES.map((range, index) => (
                        <div key={index} className="whtr-label-segment" style={{ width: `${range.percentage}%` }}>
                            <div className="whtr-label-text">{bandLabels[range.band]}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

import React from 'react';

import { Tooltip } from '../Tooltip';

import { ADULT_RANGES, calculateBMI, getIndicatorColor, getIndicatorPosition, getPediatricRanges, getRangeLabel, PEDIATRIC_THRESHOLDS } from './bmiUtils';

import './BMI.scss';

/**
 * A weight worth showing on the bar besides the current one: where a weight-loss run started
 * (a filled dot) or where it aims (a ring). The tooltip reads "<label> <bmi>".
 */
export interface BMIMarker {
    key: string;
    kind: 'start' | 'target';
    label: string;
    weight: number;
}

interface BMIProps {
    weight: number;
    height: number;
    age?: number;
    sex?: 'male' | 'female';
    isSimplified?: boolean;
    showLabels?: boolean;
    showIndicator?: boolean;
    markers?: BMIMarker[];
}

export const BMI: React.FC<BMIProps> = ({ weight, height, age, sex, isSimplified = false, showLabels = true, showIndicator = true, markers = [] }) => {
    const bmi = calculateBMI(weight, height);

    const isPediatric = age !== undefined && sex !== undefined && age >= 2 && age <= 17;
    const ranges = isPediatric ? getPediatricRanges(...PEDIATRIC_THRESHOLDS[sex][age]) : ADULT_RANGES;

    const indicatorPosition = getIndicatorPosition(bmi, ranges);
    const indicatorColor = getIndicatorColor(bmi, ranges);

    return (
        <div className={`horizontal-bar-container ${isSimplified ? 'horizontal-bar-container--is-simplified' : ''}`}>
            {showIndicator && (
                <div className="indicator-section">
                    <div className="indicator-pointer" style={{ left: `${indicatorPosition}%` }}>
                        <div className="indicator-value" style={{ color: indicatorColor }}>
                            {Math.round(bmi * 10) / 10}
                        </div>
                        <div className="pointer-arrow"></div>
                    </div>
                </div>
            )}

            <div className="horizontal-bar-track">
                <div className="horizontal-bar">
                    {ranges.map((range, index) => (
                        <div key={index} className={`bar-segment bar-segment--${range.band}`} style={{ width: `${range.percentage}%` }}>
                            <div className="range-text">{getRangeLabel(range, index, ranges.length)}</div>
                        </div>
                    ))}
                </div>
                {markers.map(marker => {
                    const markerBMI = calculateBMI(marker.weight, height);

                    return (
                        <Tooltip key={marker.key} title={`${marker.label} ${Math.round(markerBMI * 10) / 10}`}>
                            <span className={`bmi-marker bmi-marker--${marker.kind}`} style={{ left: `${getIndicatorPosition(markerBMI, ranges)}%` }} />
                        </Tooltip>
                    );
                })}
            </div>

            {showLabels && (
                <div className="labels-row">
                    {ranges.map((range, index) => (
                        <div key={index} className="label-segment" style={{ width: `${range.percentage}%` }}>
                            <div className="label-text">{isSimplified ? range.shortLabel || range.label : range.label}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

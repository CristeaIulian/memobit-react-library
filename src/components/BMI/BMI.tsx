import React, { useEffect, useRef, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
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

/** Below this many pixels apart two markers would cover each other, so they are pushed apart. */
const MARKER_MIN_GAP_PX = 20;

type MarkerNudge = 'left' | 'right' | null;

/**
 * Which way each marker is pushed so close ones stay visible side by side: of two markers nearer
 * than MARKER_MIN_GAP_PX, the one further left (or the start, at the same spot) goes left and the
 * other right. The tooltips keep the exact values.
 */
const getMarkerNudges = (markers: BMIMarker[], positions: number[], trackWidth: number): MarkerNudge[] => {
    const nudges: MarkerNudge[] = markers.map(() => null);
    const order = markers.map((_marker, index) => index).sort((a, b) => positions[a] - positions[b] || (markers[a].kind === 'start' ? -1 : 1));

    for (let i = 1; i < order.length; i++) {
        const left = order[i - 1];
        const right = order[i];

        if (((positions[right] - positions[left]) / 100) * trackWidth < MARKER_MIN_GAP_PX) {
            nudges[left] = nudges[left] ?? 'left';
            nudges[right] = 'right';
        }
    }

    return nudges;
};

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
    const t = useMessages(libMessages);
    const bandLabels = isSimplified ? t.bmiShortLabels : t.bmiLabels;
    const bmi = calculateBMI(weight, height);

    const isPediatric = age !== undefined && sex !== undefined && age >= 2 && age <= 17;
    const ranges = isPediatric ? getPediatricRanges(...PEDIATRIC_THRESHOLDS[sex][age]) : ADULT_RANGES;

    const indicatorPosition = getIndicatorPosition(bmi, ranges);
    const indicatorColor = getIndicatorColor(bmi, ranges);

    const trackRef = useRef<HTMLDivElement | null>(null);
    const [trackWidth, setTrackWidth] = useState(0);

    useEffect(() => {
        const track = trackRef.current;

        if (!track || markers.length < 2) {
            return;
        }

        const observer = new ResizeObserver(([entry]) => setTrackWidth(entry.contentRect.width));
        observer.observe(track);

        return () => observer.disconnect();
    }, [markers.length]);

    const markerBMIs = markers.map(marker => calculateBMI(marker.weight, height));
    const markerPositions = markerBMIs.map(markerBMI => getIndicatorPosition(markerBMI, ranges));
    const markerNudges = getMarkerNudges(markers, markerPositions, trackWidth);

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

            <div ref={trackRef} className="horizontal-bar-track">
                <div className="horizontal-bar">
                    {ranges.map((range, index) => (
                        <div key={index} className={`bar-segment bar-segment--${range.band}`} style={{ width: `${range.percentage}%` }}>
                            <div className="range-text">{getRangeLabel(range, index, ranges.length)}</div>
                        </div>
                    ))}
                </div>
                {markers.map((marker, index) => {
                    const nudge = markerNudges[index];

                    return (
                        <Tooltip key={marker.key} title={`${marker.label} ${Math.round(markerBMIs[index] * 10) / 10}`}>
                            <span
                                className={`bmi-marker bmi-marker--${marker.kind}${nudge ? ` bmi-marker--nudge-${nudge}` : ''}`}
                                style={{ left: `${markerPositions[index]}%` }}
                            />
                        </Tooltip>
                    );
                })}
            </div>

            {showLabels && (
                <div className="labels-row">
                    {ranges.map((range, index) => (
                        <div key={index} className="label-segment" style={{ width: `${range.percentage}%` }}>
                            <div className="label-text">{bandLabels[range.labelKey]}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

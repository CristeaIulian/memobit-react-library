import React, { useEffect, useMemo, useRef, useState } from 'react';

import { format2Digits } from '../../helpers/Numbers';
import { Tooltip, type TooltipPosition } from '../Tooltip';

import './ProgressRing.scss';

export type ProgressRingState = 'default' | 'danger' | 'success' | 'warning' | 'info';
export type ProgressRingSize = 'small' | 'medium' | 'large' | number;

/**
 * One part of a segmented ring: `max` is its share, which sets its length against the other parts,
 * and `value` how much of it is used. Past `max` the part stays full and the share beyond it is red.
 * A part with no `max` takes `value` as its length and is all red: something with no room at all.
 * A `label` names the part in a tooltip, on hover or on tap, and dims the other parts meanwhile.
 */
export interface ProgressRingSegment {
    key: string;
    label?: React.ReactNode;
    max: number;
    value: number;
}

export interface ProgressRingProps {
    children?: React.ReactNode;
    className?: string;
    label?: React.ReactNode;
    labelPosition?: 'inside' | 'below';
    /** Points along the ring, in percent (0–100), drawn as short cuts across the stroke: a budget's parts, say. */
    marks?: number[];
    rounded?: boolean;
    /** Draws the ring as parts with a gap between them, each filled on its own; `value` is then only the centre's percentage. */
    segments?: ProgressRingSegment[];
    showPercentage?: boolean;
    size?: ProgressRingSize;
    state?: ProgressRingState;
    thickness?: number;
    value: number;
}

const sizeMap: Record<Exclude<ProgressRingSize, number>, number> = {
    small: 64,
    medium: 96,
    large: 128,
};

const getSizeValue = (size: ProgressRingSize): number => (typeof size === 'number' ? size : sizeMap[size]);

export const ProgressRing: React.FC<ProgressRingProps> = ({
    children,
    className = '',
    label,
    labelPosition = 'below',
    marks = [],
    rounded = true,
    segments = [],
    showPercentage = true,
    size = 'medium',
    state = 'default',
    thickness,
    value,
}: ProgressRingProps) => {
    const clampedValue = Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 100);
    const sizeValue = getSizeValue(size);
    const strokeWidth = thickness ?? (sizeValue <= sizeMap.small ? 6 : 8);
    const radius = Math.max((sizeValue - strokeWidth) / 2, 1);
    const circumference = 2 * Math.PI * radius;
    const strokeOffset = circumference - (clampedValue / 100) * circumference;
    const center = sizeValue / 2;
    const svgRef = useRef<SVGSVGElement>(null);
    const [activeKey, setActiveKey] = useState<string | null>(null);

    // The svg turns a quarter back, so angle 0 is the top and the marks run clockwise like the value.
    const markLines = marks
        .filter(mark => Number.isFinite(mark) && mark > 0 && mark < 100)
        .map(mark => {
            const angle = (mark / 100) * 2 * Math.PI;
            const inner = radius - strokeWidth / 2 - 1;
            const outer = radius + strokeWidth / 2 + 1;

            return {
                mark,
                x1: center + inner * Math.cos(angle),
                y1: center + inner * Math.sin(angle),
                x2: center + outer * Math.cos(angle),
                y2: center + outer * Math.sin(angle),
            };
        });

    // Each part is an arc of the circle: a dash that starts where the previous part ended, less half a gap on
    // each side. Square ends, so the gaps stay as wide as drawn.
    const segmentLength = (segment: ProgressRingSegment): number => Math.max(segment.max > 0 ? segment.max : segment.value, 0);
    const segmentTotal = segments.reduce((sum, segment) => sum + segmentLength(segment), 0);
    const gap = segments.length > 1 ? Math.max(strokeWidth / 3, 2) : 0;
    const segmentArcs = segmentTotal
        ? segments.reduce<{ key: string; label?: React.ReactNode; start: number; length: number; fill: number; over: number }[]>((arcs, segment) => {
              const span = (segmentLength(segment) / segmentTotal) * circumference;
              const previous = arcs[arcs.length - 1];
              const spanStart = previous ? previous.start + previous.length + gap / 2 : 0;
              const length = Math.max(span - gap, 0);
              const value = Math.max(segment.value, 0);
              const fill = segment.max <= 0 ? 0 : value > segment.max ? (segment.max / value) * length : (value / segment.max) * length;
              const over = segment.max <= 0 ? (value > 0 ? length : 0) : value > segment.max ? length - fill : 0;

              return [...arcs, { key: segment.key, label: segment.label, start: spanStart + (length ? gap / 2 : 0), length, fill, over }];
          }, [])
        : [];
    const arcProps = (start: number, length: number) => ({
        cx: center,
        cy: center,
        r: radius,
        strokeDasharray: `${length} ${circumference}`,
        strokeDashoffset: -start,
        strokeWidth,
    });

    // A tap elsewhere closes a part's tooltip opened by a tap: a mouse closes it by leaving the part.
    useEffect(() => {
        if (activeKey === null) return;

        const handleOutsidePointerDown = (event: PointerEvent) => {
            if (event.target instanceof Element && svgRef.current?.contains(event.target) && event.target.closest('.progress-ring__segment')) return;
            setActiveKey(null);
        };

        // Captured, so a tap on another tooltip's trigger, which stops the event there, still closes this one.
        document.addEventListener('pointerdown', handleOutsidePointerDown, true);
        return () => document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    }, [activeKey]);

    const activeArc = segmentArcs.find(arc => arc.key === activeKey && arc.label);
    // The tooltip points at the middle of the part, from the side of the ring the part is on. Angle 0 is the
    // top and runs clockwise, as the svg is turned a quarter back.
    const anchor = activeArc
        ? (() => {
              const angle = ((activeArc.start + activeArc.length / 2) / circumference) * 2 * Math.PI;
              const dx = Math.sin(angle);
              const dy = -Math.cos(angle);
              const side: TooltipPosition = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'top' : 'bottom';

              return { left: center + radius * dx, top: center + radius * dy, side };
          })()
        : null;

    const segmentEvents = (arc: (typeof segmentArcs)[number]): React.SVGProps<SVGGElement> =>
        arc.label
            ? {
                  onPointerEnter: event => event.pointerType === 'mouse' && setActiveKey(arc.key),
                  onPointerLeave: event => event.pointerType === 'mouse' && setActiveKey(null),
                  onPointerDown: event => event.pointerType !== 'mouse' && setActiveKey(current => (current === arc.key ? null : arc.key)),
              }
            : {};

    const percentage = useMemo(() => `${format2Digits(clampedValue)}%`, [clampedValue]);
    const centerContent = children || (showPercentage ? percentage : labelPosition === 'inside' ? label : null);
    const showInsideLabel = labelPosition === 'inside' && label && showPercentage && !children;

    return (
        <div
            className={`progress-ring progress-ring--${state}${activeArc ? ' progress-ring--segment-active' : ''} ${className}`}
            style={
                {
                    '--progress-ring-size': `${sizeValue}px`,
                } as React.CSSProperties
            }
        >
            <div className="progress-ring__frame">
                <svg ref={svgRef} className="progress-ring__svg" viewBox={`0 0 ${sizeValue} ${sizeValue}`}>
                    {segmentArcs.length > 0 ? (
                        segmentArcs.map(arc => (
                            <g
                                key={arc.key}
                                className={`progress-ring__segment${arc.label ? ' progress-ring__segment--labelled' : ''}${arc.key === activeArc?.key ? ' progress-ring__segment--active' : ''}`}
                                {...segmentEvents(arc)}
                            >
                                <circle className="progress-ring__track" {...arcProps(arc.start, arc.length)} />
                                {arc.fill > 0 && <circle className="progress-ring__value" {...arcProps(arc.start, arc.fill)} />}
                                {arc.over > 0 && (
                                    <circle className="progress-ring__value progress-ring__value--over" {...arcProps(arc.start + arc.fill, arc.over)} />
                                )}
                            </g>
                        ))
                    ) : (
                        <>
                            <circle className="progress-ring__track" cx={center} cy={center} r={radius} strokeWidth={strokeWidth} />
                            <circle
                                className="progress-ring__value"
                                cx={center}
                                cy={center}
                                r={radius}
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeOffset}
                                strokeLinecap={rounded ? 'round' : 'butt'}
                                strokeWidth={strokeWidth}
                            />
                        </>
                    )}
                    {markLines.map(line => (
                        <line key={line.mark} className="progress-ring__mark" x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
                    ))}
                </svg>
                {activeArc && anchor && (
                    <Tooltip key={activeArc.key} title={activeArc.label} position={anchor.side} isOpen>
                        <span
                            className="progress-ring__anchor"
                            style={{ left: anchor.left - strokeWidth / 2, top: anchor.top - strokeWidth / 2, width: strokeWidth, height: strokeWidth }}
                        />
                    </Tooltip>
                )}
                {centerContent && (
                    <div className="progress-ring__content">
                        <span className="progress-ring__value-text">{centerContent}</span>
                        {showInsideLabel && <span className="progress-ring__label progress-ring__label--inside">{label}</span>}
                    </div>
                )}
            </div>
            {labelPosition === 'below' && label && <div className="progress-ring__label">{label}</div>}
        </div>
    );
};

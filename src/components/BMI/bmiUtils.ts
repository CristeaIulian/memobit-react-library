/** A BMI band; each has its colour in the `--bmi-<band>-color` custom property, which an app can override. */
export type BMIBand = 'underweight' | 'normal' | 'overweight' | 'obese' | 'severe' | 'morbid';

/** A band's name under the bar, looked up in the library's messages in the current language. */
export type BMILabelKey = 'underweight' | 'normal' | 'healthy' | 'overweight' | 'obese' | 'severe' | 'morbid';

export interface BMIRange {
    min: number;
    max: number;
    band: BMIBand;
    labelKey: BMILabelKey;
    percentage: number;
}

export const getBandColor = (band: BMIBand): string => `var(--bmi-${band}-color)`;

// CDC BMI-for-age percentile thresholds [P5, P85, P95] for ages 2–17
export const PEDIATRIC_THRESHOLDS: Record<'male' | 'female', Record<number, [number, number, number]>> = {
    male: {
        2: [14.7, 17.4, 18.4],
        3: [14.0, 16.7, 17.9],
        4: [13.7, 16.3, 17.6],
        5: [13.5, 16.2, 17.7],
        6: [13.4, 16.4, 18.0],
        7: [13.5, 16.9, 18.7],
        8: [13.7, 17.5, 19.7],
        9: [14.0, 18.3, 20.9],
        10: [14.4, 19.1, 22.1],
        11: [14.9, 20.1, 23.3],
        12: [15.4, 21.0, 24.5],
        13: [15.9, 21.9, 25.6],
        14: [16.5, 22.7, 26.5],
        15: [17.0, 23.4, 27.3],
        16: [17.5, 24.0, 27.9],
        17: [17.8, 24.5, 28.3],
    },
    female: {
        2: [14.2, 17.1, 18.0],
        3: [13.7, 16.6, 17.6],
        4: [13.4, 16.3, 17.4],
        5: [13.2, 16.3, 17.7],
        6: [13.1, 16.6, 18.2],
        7: [13.2, 17.1, 19.1],
        8: [13.4, 17.9, 20.3],
        9: [13.8, 18.8, 21.6],
        10: [14.2, 19.8, 23.0],
        11: [14.8, 20.9, 24.4],
        12: [15.4, 21.9, 25.7],
        13: [16.0, 22.8, 26.8],
        14: [16.5, 23.5, 27.7],
        15: [17.0, 24.1, 28.4],
        16: [17.4, 24.5, 28.9],
        17: [17.7, 24.8, 29.1],
    },
};

export const ADULT_RANGES: BMIRange[] = [
    { min: 0, max: 18.5, band: 'underweight', labelKey: 'underweight', percentage: 16.7 },
    { min: 18.5, max: 24.9, band: 'normal', labelKey: 'normal', percentage: 16.7 },
    { min: 25, max: 29.9, band: 'overweight', labelKey: 'overweight', percentage: 16.7 },
    { min: 30, max: 34.9, band: 'obese', labelKey: 'obese', percentage: 16.7 },
    { min: 35, max: 39.9, band: 'severe', labelKey: 'severe', percentage: 16.7 },
    { min: 40, max: 50, band: 'morbid', labelKey: 'morbid', percentage: 16.6 },
];

export const getPediatricRanges = (p5: number, p85: number, p95: number): BMIRange[] => {
    const p95Max = p95 + 8;
    return [
        { min: p5 - 5, max: p5, band: 'underweight', labelKey: 'underweight', percentage: 20 },
        { min: p5, max: p85, band: 'normal', labelKey: 'healthy', percentage: 40 },
        { min: p85, max: p95, band: 'overweight', labelKey: 'overweight', percentage: 20 },
        // The top of four bands: drawn in the severe colour, as before bands had names.
        { min: p95, max: p95Max, band: 'severe', labelKey: 'obese', percentage: 20 },
    ];
};

export const calculateBMI = (weight: number, height: number): number => weight / (height / 100) ** 2;

export const getIndicatorPosition = (bmi: number, ranges: BMIRange[]): number => {
    let currentPosition = 0;

    for (const range of ranges) {
        if (bmi <= range.max) {
            const positionInRange = (bmi - range.min) / (range.max - range.min);
            return currentPosition + Math.min(Math.max(positionInRange, 0), 1) * range.percentage;
        }
        currentPosition += range.percentage;
    }

    return 100;
};

export const getIndicatorColor = (bmi: number, ranges: BMIRange[]): string => {
    const range = ranges.find(({ max }) => bmi <= max) ?? ranges[ranges.length - 1];

    return getBandColor(range.band);
};

export const getRangeLabel = (range: BMIRange, index: number, total: number): string => {
    if (index === 0) return `<${range.max}`;
    if (index === total - 1) return `>${range.min}`;
    return `${range.min}–${range.max}`;
};

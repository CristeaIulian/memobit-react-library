import type { Language } from '../../contexts/LanguageContext';
import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { formatDate } from '../../helpers/Datetime';

import './TimelineMarkers.scss';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TimelineMarkerInfo {
    showYear: boolean;
    showDate: boolean;
    yearLabel: string;
    dateLabel: string;
}
export interface TimelineMarkersItem {
    id: string | number;
    date: string; // YYYY-MM-DD
}
// ─── Helpers ──────────────────────────────────────────────────────────────────

export const parseLocalDate = (dateString: string): Date => {
    const parts = dateString.split('-').map(Number);
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    return new Date(year, month - 1, day);
};
export const formatTimelineDate = (date: Date, granularity: 'day' | 'month', language: Language = 'en'): string =>
    granularity === 'month' ? libMessages[language].monthNames[date.getMonth()] : formatDate(date, 'DD MMM', language);
export const getDateKey = (date: Date, granularity: 'day' | 'month'): string => {
    if (granularity === 'month') {
        return `${date.getFullYear()}-${date.getMonth()}`;
    }
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};
export const getYearKey = (date: Date): string => date.getFullYear().toString();
export const calculateTimelineMarkers = <T extends TimelineMarkersItem>(
    items: T[],
    granularity: 'day' | 'month' = 'day',
    language: Language = 'en'
): Map<number, TimelineMarkerInfo> => {
    const markers = new Map<number, TimelineMarkerInfo>();
    let lastYear: string | null = null;
    let lastDate: string | null = null;

    items.forEach((item, index) => {
        const date = parseLocalDate(item.date);
        const yearKey = getYearKey(date);
        const dateKey = getDateKey(date, granularity);

        const showYear = yearKey !== lastYear;
        const showDate = dateKey !== lastDate;

        markers.set(index, {
            showYear,
            showDate,
            yearLabel: showYear ? date.getFullYear().toString() : '',
            dateLabel: showDate ? formatTimelineDate(date, granularity, language) : '',
        });

        lastYear = yearKey;
        lastDate = dateKey;
    });

    return markers;
};

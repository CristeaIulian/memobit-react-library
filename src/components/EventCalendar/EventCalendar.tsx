import { useCallback, useMemo, useState } from 'react';

import type { Language } from '../../contexts/LanguageContext';
import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { addDays, addMonths, formatDate } from '../../helpers/Datetime';
import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { useSwipe } from '../../hooks/useSwipe';
import { Button } from '../Button';
import { DayAgenda } from '../DayAgenda';
import { ToggleButtons } from '../ToggleButtons';
import { Tooltip } from '../Tooltip';

import { buildDroppedStart, getWeekDays, startOfDay } from './EventCalendar.helpers';
import { EventCalendarMonth } from './EventCalendar.Month';
import { CalendarEvent, EventCalendarProps, EventCalendarView } from './EventCalendar.types';
import { EventCalendarWeek } from './EventCalendar.Week';
import { EventCalendarYear } from './EventCalendar.Year';

import './EventCalendar.scss';

const shortMonth = (date: Date, language: Language): string => formatDate(date, 'MMM', language);

/**
 * Composed by hand rather than through `toLocaleDateString`: asking Intl for a
 * partial field set such as day + year (no month) yields a fallback like
 * "2026 (day: 19)" instead of dropping the missing field.
 */
const formatWeekTitle = (date: Date, firstDayOfWeek: 0 | 1, language: Language): string => {
    const days = getWeekDays(date, firstDayOfWeek);
    const start = days[0];
    const end = days[days.length - 1];

    if (start.getFullYear() !== end.getFullYear()) {
        return `${start.getDate()} ${shortMonth(start, language)} ${start.getFullYear()} – ${end.getDate()} ${shortMonth(end, language)} ${end.getFullYear()}`;
    }

    if (start.getMonth() !== end.getMonth()) {
        return `${start.getDate()} ${shortMonth(start, language)} – ${end.getDate()} ${shortMonth(end, language)} ${end.getFullYear()}`;
    }

    return `${start.getDate()} – ${end.getDate()} ${shortMonth(end, language)} ${end.getFullYear()}`;
};

export function EventCalendar<T>({
    activeHours,
    className,
    date,
    dayAgenda = false,
    dayEndHour = 24,
    dayStartHour = 0,
    defaultDurationMinutes = 30,
    emptyLabel,
    events,
    firstDayOfWeek = 0,
    headerExtra,
    hourHeight = 44,
    maxEventsPerDay = 3,
    onDateChange,
    onDayClick,
    onEventClick,
    onEventDrop,
    onRangeSelect,
    onViewChange,
    renderEvent,
    showHeader = true,
    showWeekNumbers = false,
    swipeNavigation = true,
    view,
}: EventCalendarProps<T>) {
    const t = useMessages(libMessages);
    const { language } = useLanguage();
    // Widest first, so the toggle reads as zooming in from left to right.
    const viewStates = useMemo(
        () => [
            { key: 'year', label: t.calendarYear, icon: 'calendar-year' as const },
            { key: 'month', label: t.calendarMonth, icon: 'calendar-month' as const },
            { key: 'week', label: t.calendarWeek, icon: 'calendar-week' as const },
        ],
        [t]
    );
    const [internalDate, setInternalDate] = useState<Date>(() => startOfDay(date ?? new Date()));
    const [internalView, setInternalView] = useState<EventCalendarView>(view ?? 'month');
    const [dragging, setDragging] = useState<CalendarEvent<T> | null>(null);
    const [agendaDate, setAgendaDate] = useState<Date | null>(null);

    const activeDate = date ?? internalDate;
    const activeView = view ?? internalView;
    const dragEnabled = Boolean(onEventDrop);

    const changeDate = useCallback(
        (next: Date) => {
            if (onDateChange) {
                onDateChange(next);
            }
            if (!date) {
                setInternalDate(next);
            }
        },
        [date, onDateChange]
    );

    const changeView = useCallback(
        (next: EventCalendarView) => {
            if (onViewChange) {
                onViewChange(next);
            }
            if (!view) {
                setInternalView(next);
            }
        },
        [onViewChange, view]
    );

    const step = useCallback(
        (direction: -1 | 1) => {
            if (activeView === 'year') {
                changeDate(addMonths(activeDate, direction * 12));
            } else if (activeView === 'month') {
                changeDate(addMonths(activeDate, direction));
            } else {
                changeDate(addDays(activeDate, direction * 7));
            }
        },
        [activeDate, activeView, changeDate]
    );

    const handleDrop = useCallback(
        (target: Date, keepTimeOfDay: boolean) => {
            if (!dragging || !onEventDrop) {
                return;
            }
            onEventDrop(dragging, buildDroppedStart(dragging, target, keepTimeOfDay));
            setDragging(null);
        },
        [dragging, onEventDrop]
    );

    // With the agenda on, a chip is a way into its day rather than into itself: the cell is
    // too cramped to aim at, and everything past `maxEventsPerDay` is behind "+N more" anyway.
    const openDay = useCallback((day: Date) => setAgendaDate(startOfDay(day)), []);

    const handleEventClick = useCallback(
        (event: CalendarEvent<T>) => {
            if (dayAgenda) {
                openDay(event.start);
                return;
            }
            onEventClick?.(event);
        },
        [dayAgenda, onEventClick, openDay]
    );

    // The week view already names its own period ("16 – 22 Nov 2026"), which answers
    // "which week is this" on its own — an ISO number beside it is a second, worse answer.
    // Left goes forward, the way a phone calendar pages: the grid slides off to reveal
    // what comes next. Restrained against the vertical axis so scrolling the week view's
    // hour grid never turns into a page change.
    const swipe = useSwipe({
        enabled: swipeNavigation,
        onSwipeLeft: () => step(1),
        onSwipeRight: () => step(-1),
    });

    const title = useMemo(() => {
        if (activeView === 'year') {
            return String(activeDate.getFullYear());
        }
        return activeView === 'month'
            ? `${t.monthNames[activeDate.getMonth()]} ${activeDate.getFullYear()}`
            : formatWeekTitle(activeDate, firstDayOfWeek, language);
    }, [activeDate, activeView, firstDayOfWeek, language, t]);

    // A month's name in the year view zooms into it.
    const openMonth = useCallback(
        (month: Date) => {
            changeDate(month);
            changeView('month');
        },
        [changeDate, changeView]
    );

    const sharedProps = {
        activeHours,
        date: activeDate,
        dragEnabled,
        draggingId: dragging?.id ?? null,
        events,
        firstDayOfWeek,
        onDayClick,
        onDragEnd: () => setDragging(null),
        onDragStart: (event: CalendarEvent<T>) => setDragging(event),
        onDrop: handleDrop,
        onRangeSelect,
        // Kept undefined when there is nothing to do with a click, so a chip does not
        // advertise itself as clickable.
        onEventClick: dayAgenda || onEventClick ? handleEventClick : undefined,
        renderEvent,
        showWeekNumbers,
    };

    return (
        <div className={['event-calendar', className ?? ''].filter(Boolean).join(' ')}>
            {showHeader && (
                <div className="event-calendar__header">
                    <div className="event-calendar__nav">
                        <Tooltip title={t.calendarPrevious}>
                            <Button icon="arrow-left" onClick={() => step(-1)} size="small" variant="plain" />
                        </Tooltip>
                        <Button onClick={() => changeDate(startOfDay(new Date()))} size="small">
                            {t.today}
                        </Button>
                        <Tooltip title={t.calendarNext}>
                            <Button icon="arrow-right" onClick={() => step(1)} size="small" variant="plain" />
                        </Tooltip>
                    </div>

                    <h2 className="event-calendar__title">{title}</h2>

                    {headerExtra && <div className="event-calendar__header-extra">{headerExtra}</div>}

                    <ToggleButtons onToggleChange={value => changeView(value as EventCalendarView)} size="small" state={activeView} states={viewStates} />
                </div>
            )}

            <div className="event-calendar__viewport" {...swipe}>
                {activeView === 'year' ? (
                    <EventCalendarYear<T>
                        date={activeDate}
                        emptyLabel={emptyLabel}
                        events={events}
                        firstDayOfWeek={firstDayOfWeek}
                        onDayClick={onDayClick}
                        // Straight to the caller: the popover already is the day's list, so a row
                        // opens the event itself rather than the day agenda.
                        onEventClick={onEventClick}
                        onOpenDay={dayAgenda ? openDay : undefined}
                        onOpenMonth={openMonth}
                    />
                ) : activeView === 'month' ? (
                    <EventCalendarMonth
                        {...sharedProps}
                        emptyLabel={emptyLabel}
                        maxEventsPerDay={maxEventsPerDay}
                        onOpenDay={dayAgenda ? openDay : undefined}
                    />
                ) : (
                    <EventCalendarWeek
                        {...sharedProps}
                        dayEndHour={dayEndHour}
                        dayStartHour={dayStartHour}
                        defaultDurationMinutes={defaultDurationMinutes}
                        hourHeight={hourHeight}
                    />
                )}
            </div>

            {agendaDate && (
                <DayAgenda<T>
                    activeHours={activeHours}
                    date={agendaDate}
                    onDateChange={setAgendaDate}
                    emptyLabel={emptyLabel}
                    events={events}
                    isOpen
                    onAdd={
                        onDayClick
                            ? day => {
                                  setAgendaDate(null);
                                  onDayClick(day);
                              }
                            : undefined
                    }
                    onClose={() => setAgendaDate(null)}
                    // The agenda stays open underneath. What the caller opens from a row is a
                    // detail view of something in this list, so closing it should land back on
                    // the list — dismissing the agenda first meant the day had to be reopened
                    // by hand every time. Drawers already stack by open order, so the caller's
                    // own panel sits on top.
                    onEventClick={onEventClick}
                    renderEvent={renderEvent}
                />
            )}
        </div>
    );
}

import React, { Fragment, useEffect, useMemo, useRef, useState } from 'react';

import { type LibMessages, libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { DatePicker } from '../DatePicker';
import { Dropdown } from '../Dropdown';
import { Icon } from '../Icon';
import { InputDate } from '../InputDate';
import { InputNumber } from '../InputNumber';
import { InputSearch } from '../InputSearch';
import { InputText } from '../InputText';
import { Rating } from '../Rating';
import { Tooltip } from '../Tooltip';

import {
    ControlPanelFilter,
    ControlPanelFilterChangeEvent,
    ControlPanelFilterOption,
    ControlPanelFilterValue,
    DEFAULT_DATE_RANGE_PRESETS,
} from './ControlPanel.types';

const DROPDOWN_RADIO_FILTER_LIMIT = 3;

const getArrayValue = (value?: ControlPanelFilterValue): Array<string | number> => {
    if (Array.isArray(value)) return value;
    if (value === null || value === undefined || typeof value === 'boolean') return [];
    return [value];
};

const getFilterArrayValue = (value: Array<string | number>): string[] | number[] => {
    if (value.every(item => typeof item === 'number')) return value as number[];
    return value.map(String);
};

// Pages often persist a filter as `x?.toString()` while the options carry the
// numeric id, so a strict comparison would never see the selection.
const isSameValue = (a: string | number, b: string | number): boolean => String(a) === String(b);

/**
 * Selected values that no option matches anymore. Pages persist filter values
 * and usually derive the options from the current data, so a value can outlive
 * its option (the tag was renamed, the last item in that category was deleted).
 * It still filters the list, so instead of hiding it we hand it back as a
 * synthetic option the user can see and remove.
 */
const getStaleOptions = (selectedValues: Array<string | number>, options: ControlPanelFilterOption[], details: string): ControlPanelFilterOption[] =>
    selectedValues
        .filter(value => value !== '' && !options.some(option => isSameValue(option.value, value)))
        .map((value): ControlPanelFilterOption => ({
            className: 'control-panel__filter-option--stale',
            details,
            icon: 'warning',
            label: String(value),
            value,
        }));

// How many selected option labels a collapsed section previews before it falls
// back to a `+N` remainder.
const SUMMARY_LABEL_LIMIT = 2;

const getSelectedOptionLabels = (filter: ControlPanelFilter): string[] => {
    const options = filter.options ?? [];
    return getArrayValue(filter.value).map(value => options.find(option => isSameValue(option.value, value))?.label ?? String(value));
};

// Preview text for a collapsed filter: enough to tell at a glance what the
// section is holding without expanding it.
const getFilterSummary = (filter: ControlPanelFilter, t: LibMessages): string | undefined => {
    const { type, value } = filter;

    if (value === null || value === undefined || value === '') return undefined;

    if (type === 'checkbox') return value === true ? t.filterOn : undefined;

    if (type === 'range') {
        const [min, max] = Array.isArray(value) ? (value as Array<number | undefined>) : [];
        if (min === undefined && max === undefined) return undefined;
        if (min === undefined) return `≤ ${max}`;
        if (max === undefined) return `≥ ${min}`;
        return `${min} – ${max}`;
    }

    if (type === 'date-range') {
        const [from, to] = Array.isArray(value) ? (value as string[]) : [];
        if (!from && !to) return undefined;
        if (!from) return t.filterUntil(to);
        if (!to) return t.filterFrom(from);
        return `${from} → ${to}`;
    }

    if (type === 'rating') return typeof value === 'number' && value > 0 ? String(value) : undefined;

    if (type === 'text' || type === 'search' || type === 'date' || type === 'number') return String(value);

    const labels = getSelectedOptionLabels(filter);
    if (labels.length === 0) return undefined;
    if (labels.length <= SUMMARY_LABEL_LIMIT) return labels.join(', ');
    return `${labels.slice(0, SUMMARY_LABEL_LIMIT).join(', ')} +${labels.length - SUMMARY_LABEL_LIMIT}`;
};

interface ControlPanelFilterItemProps {
    filter: ControlPanelFilter;
    /** Wraps the filter in a collapsible section whose header doubles as the
     *  toggle. Each section keeps its own open state, so several can be open. */
    collapsible?: boolean;
    onChange: (event: ControlPanelFilterChangeEvent) => void;
}

export const ControlPanelFilterItem: React.FC<ControlPanelFilterItemProps> = ({ filter, collapsible = false, onChange }) => {
    const t = useMessages(libMessages);
    // A checkbox filter renders as a lone chip carrying its own label — there is
    // no heading to turn into a toggle, so it always stays visible.
    const isCollapsible = collapsible && filter.type !== 'checkbox';
    const [isExpanded, setIsExpanded] = useState(filter.defaultExpanded ?? false);
    const summary = filter.summary ?? getFilterSummary(filter, t);

    const title = (
        <span className={`control-panel__filter-title${filter.isActive ? ' control-panel__filter-title--active' : ''}`}>
            {filter.isActive && <span className="control-panel__filter-active-dot" />}
            {filter.icon && <Icon name={filter.icon} />}
            {filter.label}
        </span>
    );

    const className = [
        'control-panel__filter',
        filter.type === 'checkbox' ? 'control-panel__filter--checkbox' : '',
        isCollapsible ? 'control-panel__filter--collapsible' : '',
        isCollapsible && !isExpanded ? 'control-panel__filter--collapsed' : '',
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div className={className}>
            {isCollapsible ? (
                <button className="control-panel__filter-toggle" type="button" onClick={() => setIsExpanded(current => !current)}>
                    {title}
                    {!isExpanded && summary && <span className="control-panel__filter-summary">{summary}</span>}
                    <span className="control-panel__filter-caret">
                        <Icon name={isExpanded ? 'caret-up' : 'caret-down'} />
                    </span>
                </button>
            ) : (
                filter.type !== 'checkbox' && title
            )}
            {(!isCollapsible || isExpanded) && <ControlPanelFilterControl filter={filter} onChange={onChange} />}
        </div>
    );
};

/**
 * A search box that types at the speed of the keyboard.
 *
 * The filter's `value` arrives from the page, and on the pages that own a
 * ControlPanel it gets there the long way round: the page's onChange sets its
 * own state, re-renders, rebuilds the filter array, and only then publishes it
 * back through context in an effect — which React runs after paint. A plain
 * controlled input therefore renders with a value one whole commit behind the
 * keystrokes, and typing quickly drops or re-orders characters as each render
 * resets the DOM value to the stale one.
 *
 * Holding the text locally makes the input authoritative for what the user is
 * typing, while still adopting a value the page pushes for its own reasons —
 * Clear filters, a preset, a restored session — which is any incoming value
 * that is not the echo of what we last sent out.
 */
const ControlPanelFilterSearch: React.FC<{
    placeholder?: string;
    value: string;
    onChange: (value: string) => void;
}> = ({ placeholder, value, onChange }) => {
    const [draft, setDraft] = useState(value);
    const emitted = useRef(value);

    useEffect(() => {
        if (value === emitted.current) return;
        emitted.current = value;
        setDraft(value);
    }, [value]);

    return (
        <InputSearch
            className="control-panel__filter-search"
            onChange={next => {
                emitted.current = next;
                setDraft(next);
                onChange(next);
            }}
            placeholder={placeholder}
            value={draft}
        />
    );
};

/**
 * A selected radio whose option is gone. A radio can't be unticked, so the row
 * is shown checked and clicking it clears the filter.
 */
const ControlPanelStaleRadio: React.FC<{ option: ControlPanelFilterOption; onRemove: () => void }> = ({ option, onRemove }) => {
    const t = useMessages(libMessages);

    return (
        <Tooltip title={t.filterStaleHint}>
            <div className="control-panel__filter-radio control-panel__filter-radio--selected control-panel__filter-radio--stale">
                <label className="control-panel__filter-radio-label">
                    <input checked className="control-panel__filter-radio-input" onChange={onRemove} type="checkbox" />
                    <Icon className="control-panel__filter-icon" name="warning" />
                    <span className="control-panel__filter-label">{option.label}</span>
                    <Icon className="control-panel__filter-icon" name="clear" />
                </label>
            </div>
        </Tooltip>
    );
};

interface ControlPanelFilterControlProps {
    filter: ControlPanelFilter;
    onChange: (event: ControlPanelFilterChangeEvent) => void;
}

const ControlPanelFilterControl: React.FC<ControlPanelFilterControlProps> = ({ filter, onChange: emitFilterChange }) => {
    const t = useMessages(libMessages);
    const selectedValues = getArrayValue(filter.value);
    const filterOptions = filter.options ?? [];
    const staleOptions = useMemo(
        () => getStaleOptions(getArrayValue(filter.value), filter.options ?? [], t.filterStaleDetails),
        [filter.value, filter.options, t.filterStaleDetails]
    );
    // The dropdown is handed its stale values as ordinary options, so it shows them
    // as selected and they can be unticked or cleared like any other.
    const dropdownOptions = useMemo(
        () => (staleOptions.length > 0 ? [...staleOptions, ...(filter.options ?? [])] : (filter.options ?? [])),
        [staleOptions, filter.options]
    );
    const clearSingleValue = () => emitFilterChange({ filterId: filter.id, type: filter.type, value: null, option: null, options: [] });
    // Local search state for `searchable` chips filters — lets the user type
    // to narrow a long option list (e.g. people picker) without the consumer
    // having to wire its own InputSearch.
    const [chipSearch, setChipSearch] = useState('');

    if (filter.type === 'checkbox') {
        return (
            <Chip
                count={filter.count}
                selected={filter.value === true}
                onClick={() => emitFilterChange({ filterId: filter.id, type: filter.type, value: filter.value !== true })}
            >
                {filter.label}
            </Chip>
        );
    }

    if (filter.type === 'date') {
        return (
            <InputDate
                min={filter.minDate}
                max={filter.maxDate}
                value={typeof filter.value === 'string' ? filter.value : ''}
                onChange={value => emitFilterChange({ filterId: filter.id, type: filter.type, value: value ?? null })}
            />
        );
    }

    if (filter.type === 'text') {
        return (
            <div className="control-panel__filter-text">
                <InputText
                    onChange={value => emitFilterChange({ filterId: filter.id, type: filter.type, value })}
                    placeholder={filter.placeholder}
                    value={typeof filter.value === 'string' ? filter.value : ''}
                />
            </div>
        );
    }

    if (filter.type === 'search') {
        return (
            <ControlPanelFilterSearch
                placeholder={filter.placeholder}
                value={typeof filter.value === 'string' ? filter.value : ''}
                onChange={value => emitFilterChange({ filterId: filter.id, type: filter.type, value })}
            />
        );
    }

    if (filter.type === 'number') {
        return (
            <div className="control-panel__filter-number">
                <InputNumber
                    min={filter.min}
                    max={filter.max}
                    step={filter.step}
                    placeholder={filter.placeholder}
                    value={typeof filter.value === 'number' ? filter.value : undefined}
                    onChange={value => emitFilterChange({ filterId: filter.id, type: filter.type, value: value ?? null })}
                />
            </div>
        );
    }

    if (filter.type === 'rating') {
        return (
            <Rating
                selectable
                icon={filter.ratingIcon ?? 'star'}
                maxRate={filter.maxRate ?? 10}
                rating={typeof filter.value === 'number' ? filter.value : 0}
                variant={filter.ratingVariant ?? 'warning'}
                onSelect={value => emitFilterChange({ filterId: filter.id, type: filter.type, value })}
            />
        );
    }

    if (filter.type === 'range') {
        const rangeArr = Array.isArray(filter.value) ? (filter.value as number[]) : [];
        const minVal: number | undefined = rangeArr[0];
        const maxVal: number | undefined = rangeArr[1];
        const isInvalid = minVal !== undefined && maxVal !== undefined && minVal > maxVal;
        const emitRange = (newMin: number | undefined, newMax: number | undefined) =>
            emitFilterChange({ filterId: filter.id, type: filter.type, value: [newMin, newMax] as number[] });
        return (
            <div className="control-panel__filter-range">
                <InputNumber
                    min={filter.min}
                    max={filter.max}
                    step={filter.step}
                    placeholder={t.rangeMin}
                    value={minVal}
                    error={isInvalid ? t.rangeMinExceedsMax : undefined}
                    onChange={v => emitRange(v, maxVal)}
                />
                <span className="control-panel__filter-range-sep">—</span>
                <InputNumber
                    min={filter.min}
                    max={filter.max}
                    step={filter.step}
                    placeholder={t.rangeMax}
                    value={maxVal}
                    error={isInvalid ? t.rangeMaxBelowMin : undefined}
                    onChange={v => emitRange(minVal, v)}
                />
            </div>
        );
    }

    if (filter.type === 'date-range') {
        const dateArr = Array.isArray(filter.value) ? (filter.value as string[]) : [];
        const fromStr: string | undefined = dateArr[0] || undefined;
        const toStr: string | undefined = dateArr[1] || undefined;
        const presets = filter.presets ?? DEFAULT_DATE_RANGE_PRESETS.map(preset => ({ ...preset, label: t.datePresetDays(preset.days) }));

        const parseLocalDate = (s: string | undefined): Date | undefined => {
            if (!s) return undefined;
            const parts = s.split('-').map(Number);
            const y = parts[0];
            const m = parts[1];
            const d = parts[2];
            return new Date(y, m - 1, d);
        };

        const formatToDateStr = (val: Date): string => {
            const y = val.getFullYear();
            const m = String(val.getMonth() + 1).padStart(2, '0');
            const d = String(val.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };

        const emitRange = (newFrom: string | undefined, newTo: string | undefined) =>
            emitFilterChange({ filterId: filter.id, type: filter.type, value: [newFrom ?? '', newTo ?? ''] });

        const handlePreset = (days: number) => {
            const end = filter.maxDate ? parseLocalDate(filter.maxDate) : new Date();
            if (!end) return;

            const start = new Date(end);
            start.setDate(start.getDate() - days);
            emitRange(formatToDateStr(start), formatToDateStr(end));
        };

        return (
            <div className="control-panel__filter-date-range">
                {presets.length > 0 && (
                    <div className="control-panel__filter-date-presets">
                        {presets.map(preset => (
                            <Button key={preset.days} size="small" variant="default" onClick={() => handlePreset(preset.days)}>
                                {preset.label}
                            </Button>
                        ))}
                    </div>
                )}
                <DatePicker
                    mode="range"
                    minDate={parseLocalDate(filter.minDate)}
                    maxDate={parseLocalDate(filter.maxDate)}
                    placeholder={filter.placeholder ?? t.selectRange}
                    value={fromStr && toStr ? { start: parseLocalDate(fromStr)!, end: parseLocalDate(toStr)! } : undefined}
                    onChange={val => {
                        if (val && typeof val === 'object' && !Array.isArray(val) && 'start' in val) {
                            emitRange(formatToDateStr(val.start), formatToDateStr(val.end));
                            return;
                        }

                        emitRange(undefined, undefined);
                    }}
                />
            </div>
        );
    }

    if (filter.type === 'dropdown') {
        if (!filter.multiple && filterOptions.length > 0 && filterOptions.length <= DROPDOWN_RADIO_FILTER_LIMIT) {
            return (
                <div className={`control-panel__filter-list ${filter.inline ? 'control-panel__filter-list--inline' : ''}`}>
                    {staleOptions.map(option => (
                        <ControlPanelStaleRadio key={`stale-${option.value}`} option={option} onRemove={clearSingleValue} />
                    ))}
                    {filterOptions.map(option => {
                        const isSelected = selectedValues.some(value => isSameValue(value, option.value));
                        return (
                            <div key={option.value} className={`control-panel__filter-radio ${isSelected ? 'control-panel__filter-radio--selected' : ''}`}>
                                <label className="control-panel__filter-radio-label">
                                    <input
                                        checked={isSelected}
                                        className="control-panel__filter-radio-input"
                                        name={filter.id}
                                        onChange={() =>
                                            emitFilterChange({
                                                filterId: filter.id,
                                                type: filter.type,
                                                value: option.value,
                                                option,
                                                options: [option],
                                            })
                                        }
                                        type="radio"
                                        value={option.value}
                                    />
                                    {option.color && <span className="control-panel__filter-swatch" style={{ backgroundColor: option.color }} />}
                                    {option.icon && <Icon name={option.icon} />}
                                    <span className="control-panel__filter-label">{option.label}</span>
                                    {option.count !== undefined && <span className="control-panel__filter-count">{option.count}</span>}
                                </label>
                            </div>
                        );
                    })}
                </div>
            );
        }

        return (
            <Dropdown
                className="control-panel__filter-dropdown"
                multiple={filter.multiple}
                name={filter.id}
                onChange={selectedOption => {
                    const selectedOptions = Array.isArray(selectedOption) ? selectedOption : selectedOption ? [selectedOption] : [];
                    emitFilterChange({
                        filterId: filter.id,
                        type: filter.type,
                        value: Array.isArray(selectedOption) ? getFilterArrayValue(selectedOption.map(o => o.value)) : (selectedOption?.value ?? null),
                        option: Array.isArray(selectedOption) ? null : (selectedOption as ControlPanelFilterOption | null),
                        options: selectedOptions as ControlPanelFilterOption[],
                    });
                }}
                options={dropdownOptions}
                placeholder={filter.placeholder}
                searchable={filter.searchable ?? true}
                selectedCountDisplay="inline"
                usePortal={false}
                value={typeof filter.value === 'boolean' ? null : filter.value}
            />
        );
    }

    if (filter.type === 'chips') {
        const trimmedSearch = chipSearch.trim().toLowerCase();
        const visibleOptions = filter.searchable && trimmedSearch ? filterOptions.filter(o => o.label.toLowerCase().includes(trimmedSearch)) : filterOptions;
        return (
            <div className="control-panel__filter-chips-wrap">
                {filter.searchable && filterOptions.length > 0 && (
                    <InputSearch
                        className="control-panel__filter-chip-search"
                        value={chipSearch}
                        onChange={setChipSearch}
                        placeholder={filter.placeholder ?? t.filterPlaceholder}
                    />
                )}
                <div
                    className={`control-panel__filter-chips${filter.inline === false ? ' control-panel__filter-chips--stacked' : ''}`}
                    style={
                        filter.maxHeight !== undefined
                            ? { maxHeight: typeof filter.maxHeight === 'number' ? `${filter.maxHeight}px` : filter.maxHeight, overflowY: 'auto' }
                            : undefined
                    }
                >
                    {staleOptions.map(option => (
                        <Tooltip key={`stale-${option.value}`} title={t.filterStaleHint}>
                            <Chip
                                className="control-panel__filter-chip--stale"
                                icon="warning"
                                selected
                                variant="warning"
                                onClick={() => {
                                    const nextValue = selectedValues.filter(value => !isSameValue(value, option.value));
                                    emitFilterChange({
                                        filterId: filter.id,
                                        type: filter.type,
                                        value: filter.multiple === false ? null : getFilterArrayValue(nextValue),
                                        option: null,
                                        options: filterOptions.filter(o => nextValue.some(value => isSameValue(value, o.value))),
                                    });
                                }}
                            >
                                {option.label}
                            </Chip>
                        </Tooltip>
                    ))}
                    {visibleOptions.map(option => {
                        const isSelected = selectedValues.some(value => isSameValue(value, option.value));
                        // A real tooltip rather than the chip's native `title`: these rows
                        // can be bare glyphs — an icon filter has nothing but the mark —
                        // so the hint is the only thing naming them, and the browser's own
                        // bubble arrives late and unstyled in the middle of the panel.
                        const chip = (
                            <Chip
                                color={option.color}
                                count={option.count}
                                disabled={option.disabled}
                                icon={option.icon}
                                selected={isSelected}
                                onClick={() => {
                                    if (option.disabled) return;
                                    // Chips default to multi-select, which is the long-standing
                                    // behaviour. When `multiple` is explicitly false the row is a
                                    // single choice: picking one replaces the selection rather
                                    // than adding to it, and clicking the active chip clears it.
                                    // `multiple` used to be read only by the dropdown branch, so
                                    // a chips filter declared single-select still accumulated
                                    // values and handed the consumer an array it never expected.
                                    const isSingle = filter.multiple === false;
                                    const nextValue = isSingle
                                        ? isSelected
                                            ? []
                                            : [option.value]
                                        : isSelected
                                          ? selectedValues.filter(v => !isSameValue(v, option.value))
                                          : [...selectedValues, option.value];
                                    emitFilterChange({
                                        filterId: filter.id,
                                        type: filter.type,
                                        value: isSingle ? (nextValue[0] ?? null) : getFilterArrayValue(nextValue),
                                        option,
                                        options: filterOptions.filter(o => nextValue.some(value => isSameValue(value, o.value))),
                                    });
                                }}
                            >
                                {option.imageUrl && <img className="control-panel__filter-chip-avatar" src={option.imageUrl} alt="" />}
                                {option.label}
                            </Chip>
                        );

                        return option.tooltip ? (
                            <Tooltip key={option.value} title={option.tooltip}>
                                {chip}
                            </Tooltip>
                        ) : (
                            <Fragment key={option.value}>{chip}</Fragment>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <div className={`control-panel__filter-list ${filter.inline ? 'control-panel__filter-list--inline' : ''}`}>
            {staleOptions.map(option => (
                <ControlPanelStaleRadio key={`stale-${option.value}`} option={option} onRemove={clearSingleValue} />
            ))}
            {filterOptions.map(option => {
                const isSelected = selectedValues.some(value => isSameValue(value, option.value));
                const radio = (
                    <div
                        className={`control-panel__filter-radio ${isSelected ? 'control-panel__filter-radio--selected' : ''} ${option.disabled ? 'control-panel__filter-radio--disabled' : ''}`}
                    >
                        <label className="control-panel__filter-radio-label">
                            <input
                                checked={isSelected}
                                className="control-panel__filter-radio-input"
                                disabled={option.disabled}
                                name={filter.id}
                                onChange={() => emitFilterChange({ filterId: filter.id, type: filter.type, value: option.value, option, options: [option] })}
                                type="radio"
                                value={option.value}
                            />
                            {option.color && <span className="control-panel__filter-swatch" style={{ backgroundColor: option.color }} />}
                            {option.icon && <Icon className="control-panel__filter-icon" name={option.icon} />}
                            <span className="control-panel__filter-label">{option.label}</span>
                            {option.count !== undefined && <span className="control-panel__filter-count">{option.count}</span>}
                        </label>
                    </div>
                );

                return option.tooltip ? (
                    <Tooltip key={option.value} title={option.tooltip}>
                        {radio}
                    </Tooltip>
                ) : (
                    <Fragment key={option.value}>{radio}</Fragment>
                );
            })}
        </div>
    );
};

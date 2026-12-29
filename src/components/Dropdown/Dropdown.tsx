import React, { useEffect, useId, useRef, useState } from 'react';

import { caretDown, clear } from '@memobit/icons';
import { createPortal } from 'react-dom';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { foldDiacritics, getSearchMatchRank } from '../../helpers/Search';
import { breakpoints } from '../../hooks/useBreakpoint';
import { useExitAnimation } from '../../hooks/useExitAnimation';
import { useMessages } from '../../hooks/useLanguage';
import { Button } from '../Button';
import { Icon, type IconName } from '../Icon';
import { InputText } from '../InputText';
import { Tooltip } from '../Tooltip';

import './Dropdown.scss';

export interface DropdownOption {
    className?: string;
    /** Trailing muted number (e.g. how many items carry this value), shown at the end of the row. */
    count?: number | string;
    details?: React.ReactNode;
    /** When true, the option cannot be selected. Rendered with a muted style.
     *  Renderers should also honor `tooltip` to explain why. */
    disabled?: boolean;
    icon?: IconName;
    label: string;
    /** Custom node rendered before the icon/label (e.g. an avatar), as its own column: the label and suffix wrap beside it. */
    prefix?: React.ReactNode;
    /** What the search box matches instead of `label`, e.g. the label plus its name in another language. Defaults to `label`. */
    searchText?: string;
    /** Custom node rendered right after the label (e.g. badges). */
    suffix?: React.ReactNode;
    suffixIcon?: IconName;
    /** Hover-tooltip text (rendered as a native `title` attribute) — useful for
     *  explaining a `disabled` state or adding context to an unfamiliar option. */
    tooltip?: string;
    value: string | number;
}

export type DropdownSelectedCountDisplay = 'inline' | 'floating' | 'none';

export interface DropdownProps {
    allowCustomValue?: boolean;
    autofocus?: boolean;
    className?: string;
    /** Shows the clear (×) button once something is selected. Turn it off when a value must always be set. Defaults to true. */
    clearable?: boolean;
    disabled?: boolean;
    error?: string;
    highlighted?: boolean;
    id?: string;
    label?: string;
    /** Number of selected option labels to spell out before collapsing the rest into
     *  "(+N others)", when `multiple` is true. Defaults to 1, e.g. "France (+2 others)". */
    maxVisibleSelectedLabels?: number;
    /** With search on, the list stays shut until this many characters are typed: for long lists where
     *  scrolling the whole of it is no use. 0 (the default) shows the list from the first tap. */
    minSearchLength?: number;
    /** When `showChips` is true, lets the chip row wrap onto multiple lines
     *  (container grows) instead of staying on a single scrollable line. */
    multilineChips?: boolean;
    multiple?: boolean;
    name: string;
    onChange: (option: DropdownOption | DropdownOption[] | null, name: string) => void;
    onSearchChange?: (search: string) => void;
    options: DropdownOption[];
    placeholder?: string;
    searchable?: boolean;
    searchValue?: string;
    selectedCountDisplay?: DropdownSelectedCountDisplay;
    /** When `multiple` is true, renders each selection as a removable chip
     *  instead of a joined text summary. */
    showChips?: boolean;
    /** When `multiple` is true, floats already-selected options to the top of
     *  the list while it's open (frozen for the duration of that open
     *  session), so they're easy to spot in a long list instead of being
     *  scattered wherever they sort alphabetically. */
    sortSelectedFirst?: boolean;
    success?: string;
    usePortal?: boolean;
    value?: number | number[] | string | string[] | null;
    valueAsChip?: boolean;
}

export const Dropdown: React.FC<DropdownProps> = ({
    allowCustomValue = false,
    autofocus = false,
    className = '',
    clearable = true,
    disabled = false,
    error,
    highlighted = false,
    id,
    label,
    maxVisibleSelectedLabels = 1,
    minSearchLength = 0,
    multilineChips = false,
    multiple = false,
    name,
    onChange,
    onSearchChange,
    options,
    placeholder: placeholderProp,
    searchable = true,
    searchValue,
    selectedCountDisplay = 'inline',
    showChips = false,
    sortSelectedFirst = false,
    success,
    usePortal = true,
    value,
    valueAsChip = true,
}) => {
    const t = useMessages(libMessages);
    const placeholder = placeholderProp ?? t.selectOption;
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [filterText, setFilterText] = useState<string>(searchValue || '');
    const [filteredOptions, setFilteredOptions] = useState<DropdownOption[]>(options);
    const [focusedIndex, setFocusedIndex] = useState<number>(-1);
    const [selectedOptions, setSelectedOptions] = useState<DropdownOption[]>([]);
    const [portalPosition, setPortalPosition] = useState<{ top: number; bottom: number; left: number; width: number; maxHeight: number }>({
        top: 0,
        bottom: 0,
        left: 0,
        width: 0,
        maxHeight: 300,
    });
    const [shouldOpenUpward, setShouldOpenUpward] = useState<boolean>(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const optionsRef = useRef<(HTMLLIElement | null)[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const attachMenu = useExitAnimation('dropdown-menu--leaving', menuRef);
    const uid = useId();
    const inputId = id ?? `dropdown-${uid}`;
    // Typing either filters the list (searchable) or names a new value (allowCustomValue)
    const isTypeable = searchable || allowCustomValue;

    // Snapshot of `options` with already-selected items floated to the top,
    // frozen for the duration of an open session (see effect below). Kept in
    // a ref rather than state derived live from selectedOptions so that
    // checking a box doesn't make it jump to the top mid-click — the list
    // only re-sorts the next time the dropdown is opened.
    const sortedBaseOptionsRef = useRef<DropdownOption[] | null>(null);
    // How many options at the top of that snapshot are the selected ones, so a search keeps them there.
    const frozenSelectedCountRef = useRef<number>(0);

    // Latest selection, read when a session opens without re-running the freeze on every check.
    const selectedOptionsRef = useRef(selectedOptions);
    useEffect(() => {
        selectedOptionsRef.current = selectedOptions;
    });

    // Freeze the "selected first" ordering exactly once per open session.
    useEffect(() => {
        if (isOpen && sortSelectedFirst && multiple) {
            const selectedValues = new Set(selectedOptionsRef.current.map(option => option.value));
            const selected: DropdownOption[] = [];
            const unselected: DropdownOption[] = [];
            options.forEach(option => (selectedValues.has(option.value) ? selected : unselected).push(option));
            sortedBaseOptionsRef.current = [...selected, ...unselected];
            frozenSelectedCountRef.current = selected.length;
        } else if (!isOpen) {
            sortedBaseOptionsRef.current = null;
        }
        // Reads the selection through a ref so re-checking a box mid-session doesn't reshuffle the list.
    }, [isOpen, sortSelectedFirst, multiple, options]);

    const isBelowMinSearch = searchable && filterText.trim().length < minSearchLength;

    // Filter options when filterText changes
    useEffect(() => {
        const baseOptions = sortedBaseOptionsRef.current ?? options;

        if (isBelowMinSearch) {
            setFilteredOptions([]);
        } else if (!searchable || !filterText) {
            setFilteredOptions(baseOptions);
        } else {
            // Best matches first: the whole name, then its start, then a word's start, then anywhere.
            // Within a rank the list keeps its own order, and options frozen to the top stay there.
            const needle = foldDiacritics(filterText.trim());
            const frozenOnTop = sortedBaseOptionsRef.current ? frozenSelectedCountRef.current : 0;
            const ranked = baseOptions.flatMap((option, index) => {
                const searchRank = getSearchMatchRank(foldDiacritics(option.searchText ?? option.label), needle);
                if (searchRank === null) return [];
                const labelRank = option.searchText === undefined ? null : getSearchMatchRank(foldDiacritics(option.label), needle);
                return [{ group: index < frozenOnTop ? 0 : 1, index, option, rank: Math.min(searchRank, labelRank ?? searchRank) }];
            });
            ranked.sort((a, b) => a.group - b.group || a.rank - b.rank || a.index - b.index);
            setFilteredOptions(ranked.map(match => match.option));
        }

        // Reset focused index when options change
        setFocusedIndex(-1);
    }, [filterText, options, searchable, isOpen, isBelowMinSearch]);

    // Tracks the value seen on the previous run of the controlled-value
    // effect below. Lets us tell apart "value actually changed" (parent
    // committed a new selection or cleared it) from "value unchanged, effect
    // re-fired because options/multiple/etc reference changed" (common when
    // parents pass an inline .map() result as options). The distinction
    // matters because filterText carries user-typed search text — wiping it
    // on every options-ref change destroyed the typed text mid-keystroke.
    const prevValueRef = useRef<typeof value>(value);

    // Set when the user ticks or unticks an option: the value change that follows
    // keeps the search text, so they can carry on working through the same matches.
    const keepFilterOnValueChangeRef = useRef(false);

    // The menu's natural width, measured once per open so it doesn't jump around
    // while the search narrows the list.
    const menuWidthRef = useRef<number | null>(null);

    // Handle controlled component behavior with value prop.
    //
    // Two responsibilities, treated differently:
    //   1. selectedOptions — keep in sync with `value` against the current
    //      `options` list. Always update so a late-arriving options list
    //      can resolve a label for an already-set value.
    //   2. filterText (the search input contents) — only touch when `value`
    //      actually transitions. If `value` is unchanged and the effect
    //      re-fired purely because the options array got a new reference,
    //      the user may be actively typing and we MUST NOT clobber their
    //      input.
    useEffect(() => {
        const prevValue = prevValueRef.current;
        prevValueRef.current = value;
        const valueChanged = !Object.is(prevValue, value);
        const resetFilter = valueChanged && !keepFilterOnValueChangeRef.current;
        if (valueChanged) keepFilterOnValueChangeRef.current = false;

        // Reset scenarios — only touch filterText if value actually transitioned.
        if (value === null || value === undefined) {
            if (valueChanged) {
                setSelectedOptions([]);
                if (resetFilter) setFilterText('');
            }
            return;
        }

        if (multiple && Array.isArray(value) && value.length === 0) {
            if (valueChanged) {
                setSelectedOptions([]);
                if (resetFilter) setFilterText('');
            }
            return;
        }

        if (!multiple && value === '') {
            if (valueChanged) {
                setSelectedOptions([]);
                setFilterText('');
            }
            return;
        }

        if (options.length > 0) {
            if (multiple && Array.isArray(value)) {
                // Compared as strings, like the single-select branch: a page that keeps
                // `['5']` for a numeric option 5 should still see it selected.
                const selectedValues = new Set(value.map(String));
                const selected = options.filter(option => selectedValues.has(option.value.toString()));
                setSelectedOptions(selected);
                // Multiple mode shows chips, not search text — clear filterText
                // when the value actually changes, but never on an options-ref
                // re-render (user could be typing to add another chip).
                if (resetFilter) setFilterText('');
            } else if (!multiple && (typeof value === 'string' || typeof value === 'number')) {
                // Handle both string and number values for single selection
                const selectedOption = options.find(option => {
                    if (typeof option.value === 'number' && typeof value === 'number') {
                        return option.value === value;
                    }
                    return option.value.toString() === value.toString();
                });

                if (selectedOption) {
                    setSelectedOptions([selectedOption]);
                    // Only sync the displayed label when value actually changes.
                    // If user is searching with a value already set, preserve typing.
                    if (valueChanged) setFilterText(selectedOption.label);
                } else if (allowCustomValue && typeof value === 'string' && value.trim()) {
                    // If custom values are allowed and value is a non-empty string, show it as a custom option
                    const customOption: DropdownOption = {
                        label: value.trim(),
                        value: value.trim(),
                        className: 'custom-option',
                    };
                    setSelectedOptions([customOption]);
                    if (valueChanged) setFilterText(value.trim());
                } else {
                    // If value doesn't match any option, clear selection — but
                    // only on actual value change, not on options-ref churn.
                    if (valueChanged) {
                        setSelectedOptions([]);
                        setFilterText('');
                    }
                }
            }
        } else if (allowCustomValue && !multiple && typeof value === 'string' && value.trim()) {
            // If no options but custom values are allowed and value is a non-empty string, show it
            const customOption: DropdownOption = {
                label: value.trim(),
                value: value.trim(),
                className: 'custom-option',
            };
            setSelectedOptions([customOption]);
            if (valueChanged) setFilterText(value.trim());
        } else {
            // If no options available yet, clear the display — only when value transitions.
            if (valueChanged) {
                setSelectedOptions([]);
                setFilterText('');
            }
        }
    }, [value, options, multiple, searchable, allowCustomValue]);

    // Sync external searchValue with internal filterText
    useEffect(() => {
        if (searchable && searchValue !== undefined) {
            setFilterText(searchValue);
        }
    }, [searchValue, searchable]);

    // Calculate if dropdown should open upward and update portal position
    useEffect(() => {
        if (!isOpen || !dropdownRef.current) return;

        const calculatePosition = () => {
            if (!dropdownRef.current) return;

            // getBoundingClientRect is relative to the *layout* viewport, which is
            // also what `position: fixed` is anchored to — so the menu can be glued
            // to the input with no scroll-offset math. That matters because the
            // field often lives inside a scroll container (drawer/modal body) whose
            // scrolling never touches `window.scrollY`; the old absolute + scrollY
            // math silently drifted or clipped in that case.
            const rect = dropdownRef.current.getBoundingClientRect();

            // The *visual* viewport shrinks when the mobile keyboard opens (and,
            // unlike `window.innerHeight`, reflects it). Use it to decide direction
            // and cap height so the list never renders behind the keyboard.
            const vv = window.visualViewport;
            const visibleTop = vv?.offsetTop ?? 0;
            const visibleHeight = vv?.height ?? window.innerHeight;
            const visibleBottom = visibleTop + visibleHeight;

            const preferredHeight = 300; // Design max height of the dropdown menu
            const gap = 8; // Breathing room from the viewport edge

            const spaceBelow = visibleBottom - rect.bottom;
            const spaceAbove = rect.top - visibleTop;

            // Open upward only when there isn't room below and there's genuinely
            // more room above.
            const openUpward = spaceBelow < preferredHeight && spaceAbove > spaceBelow;
            setShouldOpenUpward(openUpward);

            if (usePortal) {
                const available = Math.max(0, (openUpward ? spaceAbove : spaceBelow) - gap);

                const viewportWidth = document.documentElement.clientWidth;
                const isPhone = viewportWidth <= breakpoints.mobile.max;

                const menu = menuRef.current;
                if (!isPhone && menu && menuWidthRef.current === null) {
                    const currentWidth = menu.style.width;
                    menu.style.width = 'max-content';
                    menuWidthRef.current = menu.offsetWidth;
                    menu.style.width = currentWidth;
                }

                // On a phone the field already spans the usable width of its page, drawer or
                // modal, so the menu matches it: growing to fit the options would push it past
                // the edge of that surface. Only a narrow field (a Month picker beside Day and
                // Year) lets it grow, to a width the list stays usable at.
                // Elsewhere it is as wide as the options need, never narrower than the field.
                // Either way it is nudged left when it would otherwise run off the viewport.
                const minPhoneMenuWidth = 240;
                const maxMenuWidth = 360;
                const wantedWidth = isPhone ? minPhoneMenuWidth : Math.min(menuWidthRef.current ?? rect.width, maxMenuWidth);
                const width = Math.max(rect.width, Math.min(wantedWidth, viewportWidth - gap * 2));

                setPortalPosition({
                    // Fixed coordinates: no scroll offset added.
                    top: rect.bottom,
                    // For upward menus we anchor by `bottom`; `bottom` in a fixed
                    // box is measured from the layout viewport's bottom edge.
                    bottom: window.innerHeight - rect.top,
                    left: Math.max(gap, Math.min(rect.left, viewportWidth - gap - width)),
                    width,
                    maxHeight: Math.min(preferredHeight, available),
                });
            }
        };

        calculatePosition();

        const vv = window.visualViewport;
        // Capture-phase scroll catches scrolling of any ancestor container, not
        // just the window (drawer/modal bodies scroll internally).
        window.addEventListener('scroll', calculatePosition, true);
        window.addEventListener('resize', calculatePosition);
        // visualViewport fires on keyboard open/close and on-screen pan — the
        // events `window` misses on mobile (iOS in particular).
        vv?.addEventListener('resize', calculatePosition);
        vv?.addEventListener('scroll', calculatePosition);

        return () => {
            menuWidthRef.current = null;
            window.removeEventListener('scroll', calculatePosition, true);
            window.removeEventListener('resize', calculatePosition);
            vv?.removeEventListener('resize', calculatePosition);
            vv?.removeEventListener('scroll', calculatePosition);
        };
    }, [isOpen, usePortal]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                // For portal, also check if click is inside the portal menu
                if (usePortal && isOpen) {
                    if (menuRef.current?.contains(event.target as Node)) {
                        return;
                    }
                }

                // Auto-create custom value on close when allowCustomValue is enabled
                if (allowCustomValue && !multiple && filterText.trim()) {
                    const matchesSelection = selectedOptions.length > 0 && selectedOptions[0].label.toLowerCase() === filterText.trim().toLowerCase();

                    if (!matchesSelection) {
                        const existingOption = options.find(o => o.label.toLowerCase() === filterText.toLowerCase() || o.value.toString() === filterText);
                        const resolvedOption: DropdownOption = existingOption || {
                            label: filterText.trim(),
                            value: filterText.trim(),
                            className: 'custom-option',
                        };
                        setSelectedOptions([resolvedOption]);
                        setFilterText(resolvedOption.label);
                        setIsOpen(false);
                        if (onChange) {
                            onChange(resolvedOption, name);
                        }
                        return;
                    }
                }

                setIsOpen(false);

                // Restore the selected value text when closing in single selection mode
                if (!multiple && selectedOptions.length > 0) {
                    setFilterText(selectedOptions[0].label);
                } else if (multiple && searchable) {
                    setFilterText('');
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [allowCustomValue, filterText, isOpen, multiple, name, onChange, options, searchable, selectedOptions, usePortal]);

    const handleOptionClick = (option: DropdownOption) => {
        if (option.disabled) return;
        if (multiple) {
            const isSelected = selectedOptions.some(selected => selected.value === option.value);
            let newSelection: DropdownOption[];

            if (isSelected) {
                newSelection = selectedOptions.filter(selected => selected.value !== option.value);
            } else {
                newSelection = [...selectedOptions, option];
            }

            // A checkbox list keeps the search so several matches can be ticked in a row. A chip
            // picker clears it after a pick, ready for the next name.
            if (isSelected || !showChips) {
                keepFilterOnValueChangeRef.current = true;
            } else if (searchable) {
                setFilterText('');
            }

            setSelectedOptions(newSelection);

            if (onChange) {
                onChange(newSelection, name);
            }
        } else {
            if (searchable) {
                setFilterText(option.label);
            } else {
                setFilterText(option.label);
            }
            setSelectedOptions([option]);
            setIsOpen(false);

            if (onChange) {
                onChange(option, name);
            }
        }
    };

    const handleCreateCustomValue = () => {
        if (!allowCustomValue || !filterText.trim()) return;

        // Check if custom value already exists
        const existingOption = options.find(option => option.label.toLowerCase() === filterText.toLowerCase() || option.value.toString() === filterText);

        if (existingOption) {
            handleOptionClick(existingOption);
            return;
        }

        // Create new custom option
        const customOption: DropdownOption = {
            label: filterText.trim(),
            value: filterText.trim(),
            className: 'custom-option',
        };

        if (multiple) {
            const newSelection = [...selectedOptions, customOption];
            setSelectedOptions(newSelection);
            setFilterText('');

            if (onChange) {
                onChange(newSelection, name);
            }
        } else {
            setSelectedOptions([customOption]);
            setFilterText(customOption.label);
            setIsOpen(false);

            if (onChange) {
                onChange(customOption, name);
            }
        }
    };

    const handleRemoveSelectedOption = (optionToRemove: DropdownOption) => {
        const newSelection = selectedOptions.filter(selected => selected.value !== optionToRemove.value);
        setSelectedOptions(newSelection);

        if (onChange) {
            if (multiple) {
                keepFilterOnValueChangeRef.current = true;
                onChange(newSelection, name);
            } else {
                onChange(null, name);
                if (!searchable) {
                    setFilterText('');
                }
            }
        }
    };

    const handleClear = () => {
        setSelectedOptions([]);
        if (!searchable || !multiple) {
            setFilterText('');
        }

        // Clearing is usually the start of picking something else: a typeable field takes the focus, which keeps the
        // mobile keyboard up, and an open list stays open.
        if (isTypeable) {
            inputRef.current?.focus();
        } else {
            setIsOpen(false);
        }

        if (onChange) {
            onChange(multiple ? [] : null, name);
        }
    };

    // Pressing a button takes the focus from the input, which hides the mobile keyboard before the click even runs.
    const keepInputFocus = (event: React.MouseEvent) => event.preventDefault();

    const handleInputChange = (inputValue: string) => {
        setFilterText(inputValue);

        if (!isOpen) {
            setIsOpen(true);
        }

        onSearchChange?.(inputValue);
    };

    const handleInputClick = () => {
        if (disabled) return;

        setIsOpen(true);

        // Clear filter text in single-select mode to show all options (only when a value is already selected)
        if (!multiple && searchable && selectedOptions.length > 0) {
            setFilterText('');
        }

        if (multiple || searchable) {
            inputRef.current?.focus();
        }
    };

    const toggleDropdown = () => {
        if (disabled) return;

        setIsOpen(!isOpen);

        if (!isOpen) {
            setFocusedIndex(-1);

            // Clear filter text in single-select mode to show all options (only when a value is already selected)
            if (!multiple && searchable && selectedOptions.length > 0) {
                setFilterText('');
            }

            if (multiple || searchable) {
                inputRef.current?.focus();
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (disabled) return;

        if (!isOpen) {
            if (e.key === 'ArrowDown' || e.key === 'Enter') {
                setIsOpen(true);
                e.preventDefault();
            }
            return;
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (allowCustomValue && filterText && filteredOptions.length === 0) {
                    // No options to navigate to
                    return;
                }
                setFocusedIndex(prevIndex => {
                    const maxIndex =
                        allowCustomValue && filterText && !filteredOptions.some(o => o.label.toLowerCase() === filterText.toLowerCase())
                            ? filteredOptions.length
                            : filteredOptions.length - 1;

                    const newIndex = prevIndex < maxIndex ? prevIndex + 1 : 0;
                    if (newIndex < filteredOptions.length && optionsRef.current[newIndex]) {
                        optionsRef.current[newIndex]?.scrollIntoView({ block: 'nearest' });
                    }
                    return newIndex;
                });
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (allowCustomValue && filterText && filteredOptions.length === 0) {
                    return;
                }
                setFocusedIndex(prevIndex => {
                    const maxIndex =
                        allowCustomValue && filterText && !filteredOptions.some(o => o.label.toLowerCase() === filterText.toLowerCase())
                            ? filteredOptions.length
                            : filteredOptions.length - 1;

                    const newIndex = prevIndex > 0 ? prevIndex - 1 : maxIndex;
                    if (newIndex < filteredOptions.length && optionsRef.current[newIndex]) {
                        optionsRef.current[newIndex]?.scrollIntoView({ block: 'nearest' });
                    }
                    return newIndex;
                });
                break;
            case 'Enter':
                e.preventDefault();
                if (focusedIndex >= 0 && focusedIndex < filteredOptions.length) {
                    handleOptionClick(filteredOptions[focusedIndex]);
                } else if (allowCustomValue && filterText && focusedIndex === filteredOptions.length) {
                    // Focus is on "Create custom value" option
                    handleCreateCustomValue();
                } else if (allowCustomValue && filterText && filteredOptions.length === 0) {
                    // No options available, create custom value
                    handleCreateCustomValue();
                }
                break;
            case 'Escape':
                e.preventDefault();
                setIsOpen(false);

                // Restore the selected value text when closing in single selection mode
                if (!multiple && selectedOptions.length > 0) {
                    setFilterText(selectedOptions[0].label);
                } else if (multiple && searchable) {
                    setFilterText('');
                }
                break;
            case 'Backspace':
                if (multiple && filterText === '' && selectedOptions.length > 0) {
                    e.preventDefault();
                    handleRemoveSelectedOption(selectedOptions[selectedOptions.length - 1]);
                }
                break;
            default:
                break;
        }
    };

    const isOptionSelected = (option: DropdownOption): boolean => {
        return selectedOptions.some(selected => selected.value === option.value);
    };

    const getMultiSelectDisplayText = (): string => {
        if (selectedOptions.length === 0) {
            return '';
        }

        const visibleCount = Math.max(1, maxVisibleSelectedLabels);

        if (selectedOptions.length <= visibleCount) {
            return selectedOptions.map(option => option.label).join(', ');
        }

        const visibleLabels = selectedOptions
            .slice(0, visibleCount)
            .map(option => option.label)
            .join(', ');
        const remaining = selectedOptions.length - visibleCount;

        return t.selectedWithOthers(visibleLabels, remaining);
    };

    const getDisplayText = (): string => {
        // In chip mode the selections are rendered as chips, not text — the
        // field itself is always a pure search box.
        if (multiple && showChips) {
            return filterText;
        }

        // While open and searchable, the field is a pure search box — never
        // pre-fill it with the selected label/summary, so typing to search
        // doesn't require deleting stale autofilled text first.
        if (searchable && isOpen) {
            return filterText;
        }

        if (selectedOptions.length > 0) {
            if (multiple) {
                return getMultiSelectDisplayText();
            }
            return selectedOptions[0].label;
        }

        return '';
    };

    const getPlaceholderText = (): string => {
        if (multiple && showChips) {
            return selectedOptions.length > 0 ? '' : placeholder;
        }
        if (isOpen && searchable) {
            return placeholder;
        }
        if (selectedOptions.length > 0) {
            return '';
        }
        return placeholder;
    };

    const renderSelectedCount = () => {
        if (!multiple || selectedOptions.length === 0 || selectedCountDisplay === 'none') {
            return null;
        }

        if (selectedCountDisplay === 'floating') {
            return <div className="dropdown-selected-count">{t.selectedCount(selectedOptions.length)}</div>;
        }

        return null;
    };

    const shouldShowCreateOption = (): boolean => {
        return !!(
            allowCustomValue &&
            filterText &&
            filterText.trim() &&
            !filteredOptions.some(option => option.label.toLowerCase() === filterText.toLowerCase() || option.value.toString() === filterText)
        );
    };

    const renderDropdownMenu = () => {
        // Under the minimum search there is nothing to offer yet, not even a "no options" line.
        if (!isOpen || disabled || isBelowMinSearch) return null;

        const menuContent = (
            <div
                ref={attachMenu}
                className={`dropdown-menu ${usePortal ? 'dropdown-menu--portal' : ''} ${shouldOpenUpward ? 'dropdown-menu--upward' : ''}`}
                style={
                    usePortal
                        ? {
                              position: 'fixed',
                              top: shouldOpenUpward ? 'auto' : `${portalPosition.top}px`,
                              bottom: shouldOpenUpward ? `${portalPosition.bottom}px` : 'auto',
                              left: `${portalPosition.left}px`,
                              width: `${portalPosition.width}px`,
                              maxHeight: `${portalPosition.maxHeight}px`,
                              zIndex: 9999,
                          }
                        : undefined
                }
            >
                {filteredOptions.length > 0 || shouldShowCreateOption() ? (
                    <ul className="dropdown-options-list">
                        {filteredOptions.map((option, index) => (
                            <li
                                key={`dd-option-${uid}-${index}`}
                                ref={el => {
                                    optionsRef.current[index] = el;
                                }}
                                className={`dropdown-option ${option.className || ''} ${focusedIndex === index ? 'focused' : ''} ${isOptionSelected(option) ? 'selected' : ''} ${option.disabled ? 'dropdown-option--disabled' : ''}`}
                                onClick={() => handleOptionClick(option)}
                                onMouseEnter={() => setFocusedIndex(index)}
                                title={option.tooltip}
                            >
                                {multiple && (
                                    <div className="dropdown-option-checkbox">
                                        <div className={`checkbox ${isOptionSelected(option) ? 'checked' : ''}`}>
                                            {isOptionSelected(option) && (
                                                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                                                    <path
                                                        d="M9 1L3.5 6.5L1 4"
                                                        stroke="currentColor"
                                                        strokeWidth="1.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    />
                                                </svg>
                                            )}
                                        </div>
                                    </div>
                                )}
                                <div className="dropdown-option-content">
                                    <span className="dropdown-option-label">
                                        {option.prefix && <span className="dropdown-option-prefix">{option.prefix}</span>}
                                        <span className="dropdown-option-text">
                                            {option.icon && <Icon name={option.icon} />}
                                            <span>{option.label}</span>
                                            {option.suffixIcon && <Icon name={option.suffixIcon} />}
                                            {option.suffix && <span className="dropdown-option-suffix">{option.suffix}</span>}
                                        </span>
                                    </span>
                                    {option.details && <span className="dropdown-option-details">{option.details}</span>}
                                </div>
                                {option.count !== undefined && <span className="dropdown-option-count">{option.count}</span>}
                            </li>
                        ))}

                        {shouldShowCreateOption() && (
                            <li
                                ref={el => {
                                    optionsRef.current[filteredOptions.length] = el;
                                }}
                                className={`dropdown-option dropdown-option--create ${focusedIndex === filteredOptions.length ? 'focused' : ''}`}
                                onClick={handleCreateCustomValue}
                                onMouseEnter={() => setFocusedIndex(filteredOptions.length)}
                            >
                                <div className="dropdown-option-content">
                                    <span className="dropdown-option-label">
                                        <Icon name="plus" />
                                        <span>{t.createOption(filterText)}</span>
                                    </span>
                                </div>
                            </li>
                        )}
                    </ul>
                ) : (
                    <div className="dropdown-no-options">{t.noOptions}</div>
                )}
            </div>
        );

        if (usePortal) {
            return createPortal(menuContent, document.body);
        }

        return menuContent;
    };

    const selectedSingleOption = !multiple && selectedOptions.length === 1 ? selectedOptions[0] : null;
    const showValueChip = valueAsChip && !isOpen && !multiple && selectedOptions.length > 0;
    const showSelectedPrefixIcon = Boolean(selectedSingleOption?.icon && !filterText && !showValueChip);
    const showSelectedSuffixIcon = Boolean(selectedSingleOption?.suffixIcon && !showValueChip);
    const chipsMode = multiple && showChips;
    const showClearButton = clearable && selectedOptions.length > 0;

    return (
        <div
            className={`dropdown-container ${error ? 'dropdown-error' : ''} ${success ? 'dropdown-success' : ''} ${highlighted ? 'dropdown-highlighted' : ''} ${multiple ? 'multiple' : ''} ${disabled ? 'disabled' : ''} ${multiple ? `count-display-${selectedCountDisplay}` : ''} ${className}`}
            ref={dropdownRef}
        >
            {label && (
                <label htmlFor={inputId} className="dropdown-label">
                    {label}
                </label>
            )}

            <div
                className={`dropdown-input-container ${showSelectedPrefixIcon ? 'dropdown-input-container--has-prefix-icon' : ''} ${showSelectedSuffixIcon ? 'dropdown-input-container--has-suffix-icon' : ''} ${chipsMode ? 'dropdown-input-container--chips' : ''} ${chipsMode && multilineChips ? 'dropdown-input-container--chips-multiline' : ''} ${showClearButton ? 'dropdown-input-container--clearable' : ''}`}
            >
                {showSelectedPrefixIcon && selectedSingleOption?.icon && (
                    <span className="dropdown-selected-icon dropdown-selected-icon--prefix">
                        <Icon name={selectedSingleOption.icon} />
                    </span>
                )}

                {showValueChip && selectedSingleOption && (
                    <span className="dropdown-value-chip" onClick={handleInputClick}>
                        {selectedSingleOption.icon && <Icon name={selectedSingleOption.icon} />}
                        <span className="dropdown-value-chip__label">{selectedSingleOption.label}</span>
                    </span>
                )}

                {chipsMode &&
                    selectedOptions.map(option => (
                        <span key={`dd-chip-${option.value}`} className="dropdown-chip">
                            <span className="dropdown-chip__label">{option.label}</span>
                            <Tooltip title={t.remove}>
                                <button
                                    type="button"
                                    className="dropdown-chip__remove"
                                    disabled={disabled}
                                    onMouseDown={keepInputFocus}
                                    onClick={event => {
                                        event.stopPropagation();
                                        handleRemoveSelectedOption(option);
                                    }}
                                >
                                    {clear}
                                </button>
                            </Tooltip>
                        </span>
                    ))}

                <InputText
                    ref={inputRef}
                    id={inputId}
                    placeholder={showValueChip ? '' : getPlaceholderText()}
                    value={showValueChip ? '' : getDisplayText()}
                    onChange={isTypeable ? handleInputChange : undefined}
                    onClick={handleInputClick}
                    onKeyDown={handleKeyDown}
                    autoComplete="off"
                    autoFocus={autofocus}
                    disabled={disabled}
                    // A pick-only dropdown is read-only, which keeps the mobile keyboard closed
                    readOnly={!isTypeable}
                />

                <div className="dropdown-actions-buttons">
                    {showSelectedSuffixIcon && selectedSingleOption?.suffixIcon && (
                        <span className="dropdown-selected-icon dropdown-selected-icon--suffix">
                            <Icon name={selectedSingleOption.suffixIcon} />
                        </span>
                    )}

                    {showClearButton && (
                        <span className="dropdown-action-button dropdown-clear-button" onMouseDown={keepInputFocus}>
                            <Button variant="plain" onClick={handleClear} disabled={disabled}>
                                {clear}
                            </Button>
                        </span>
                    )}

                    <span className={`dropdown-action-button dropdown-toggle-button ${isOpen ? 'open' : ''}`}>
                        <Button variant="plain" onClick={toggleDropdown} disabled={disabled}>
                            {caretDown}
                        </Button>
                    </span>
                </div>

                {renderSelectedCount()}
            </div>

            {renderDropdownMenu()}

            {error && <span className="dropdown-error-message">{error}</span>}
            {success && <span className="dropdown-success-message">{success}</span>}
        </div>
    );
};

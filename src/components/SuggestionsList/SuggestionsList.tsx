import { useCallback, useMemo, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { format2Digits } from '../../helpers/Numbers';
import { useMessages } from '../../hooks/useLanguage';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { InputSearch } from '../InputSearch';
import { Tooltip } from '../Tooltip';

import './SuggestionsList.scss';

type SortDirection = 'asc' | 'desc';

interface SortIconProps {
    state: 'unsorted' | 'asc' | 'desc';
}

function SortIcon({ state }: SortIconProps) {
    return (
        <span className={`suggestions-list__sort-icon suggestions-list__sort-icon--${state}`}>
            <Icon name={state === 'asc' ? 'arrow-up' : state === 'desc' ? 'arrow-down' : 'arrow-bidirectional-vertical'} />
        </span>
    );
}

export interface SuggestionsListElement {
    name: string;
    value: number | string;
    unit: string;
}

interface SuggestionsListProps {
    data: SuggestionsListElement[];
    label?: string;
    title?: string;
    tooltip?: string;
    enableSearch?: boolean;
    onRowClick?: (item: SuggestionsListElement) => void;
    /** Starts unfolded, for a place where the list is the whole point rather than an extra; it can still be folded. */
    defaultOpen?: boolean;
}

const capLimit = 10;

export const SuggestionsList = ({ data, label, title, tooltip, enableSearch = false, onRowClick, defaultOpen = false }: SuggestionsListProps) => {
    const t = useMessages(libMessages);
    const [isVisible, setIsVisible] = useState(defaultOpen);
    const [isShowMoreEnabled, setShowMoreEnabled] = useState(false);
    const [searchValue, setSearchValue] = useState('');
    const [sortKey, setSortKey] = useState<'name' | 'value' | null>(null);
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

    const filteredData = useMemo(() => {
        if (!searchValue.trim()) return data;
        return data.filter(item => item.name.toLowerCase().includes(searchValue.toLowerCase()));
    }, [data, searchValue]);

    const sortedData = useMemo(() => {
        if (!sortKey) return filteredData;

        const sorted = [...filteredData].sort((a, b) => {
            const aValue = sortKey === 'name' ? a.name : a.value;
            const bValue = sortKey === 'name' ? b.name : b.value;

            if (typeof aValue === 'number' && typeof bValue === 'number') {
                return aValue - bValue;
            }
            return String(aValue).localeCompare(String(bValue));
        });

        return sortDirection === 'asc' ? sorted : sorted.reverse();
    }, [filteredData, sortKey, sortDirection]);

    const slicedData = useMemo(() => (isShowMoreEnabled ? [...sortedData] : sortedData.slice(0, capLimit)), [sortedData, isShowMoreEnabled]);
    const moreThanCapLimit = sortedData.length > capLimit;

    const toggleList = () => {
        setIsVisible(!isVisible);
    };

    const toggleShowMore = useCallback(() => {
        setShowMoreEnabled(!isShowMoreEnabled);
    }, [isShowMoreEnabled]);

    const toggleSort = useCallback(
        (column: 'name' | 'value') => {
            if (sortKey === column) {
                setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
            } else {
                setSortKey(column);
                setSortDirection('asc');
            }
        },
        [sortKey]
    );

    const suggestionListContent = useMemo(
        () => (
            <div className="list-suggestions-list">
                <Tooltip title={tooltip}>
                    <legend>{title || t.suggestionsTitle}</legend>
                </Tooltip>
                {enableSearch && (
                    <div className="list-suggestions-list-search">
                        <InputSearch value={searchValue} onChange={setSearchValue} placeholder={t.searchSuggestions} />
                    </div>
                )}
                <div className="list-suggestions-list-rows">
                    <div className="list-suggestions-list-header">
                        <button
                            type="button"
                            className="list-suggestions-list-header-cell list-suggestions-list-header-cell--name"
                            onClick={() => toggleSort('name')}
                        >
                            {t.suggestionsName}
                            <SortIcon state={sortKey === 'name' ? sortDirection : 'unsorted'} />
                        </button>
                        <button
                            type="button"
                            className="list-suggestions-list-header-cell list-suggestions-list-header-cell--value"
                            onClick={() => toggleSort('value')}
                        >
                            {t.suggestionsValue}
                            <SortIcon state={sortKey === 'value' ? sortDirection : 'unsorted'} />
                        </button>
                    </div>
                    {slicedData.map((el, index) => {
                        return (
                            <div
                                className={`list-suggestions-list-row ${onRowClick ? 'list-suggestions-list-row--clickable' : ''}`}
                                key={`list-suggestions-list-row-${index}`}
                                onClick={() => onRowClick?.(el)}
                                tabIndex={onRowClick ? 0 : undefined}
                                onKeyDown={e => {
                                    if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                                        e.preventDefault();
                                        onRowClick(el);
                                    }
                                }}
                            >
                                <div>{el.name}</div>
                                <div>
                                    {typeof el.value === 'number' && format2Digits(el.value)}
                                    {typeof el.value === 'string' && el.value}
                                    {el.unit}
                                </div>
                            </div>
                        );
                    })}
                    {slicedData.length === 0 && <div className="list-suggestions-list-empty">{t.suggestionsNoResults}</div>}
                </div>
                {moreThanCapLimit && (
                    <span className="link" onClick={toggleShowMore}>
                        {t.suggestionsShowMore(isShowMoreEnabled)}
                    </span>
                )}
            </div>
        ),
        [
            enableSearch,
            isShowMoreEnabled,
            moreThanCapLimit,
            onRowClick,
            searchValue,
            slicedData,
            sortKey,
            sortDirection,
            t,
            title,
            toggleShowMore,
            toggleSort,
            tooltip,
        ]
    );

    return (
        <div className="suggestions-list">
            <div>
                <Button icon={isVisible ? 'caret-up' : 'caret-down'} onClick={toggleList}>
                    {t.suggestionsToggle(isVisible, label)}
                </Button>
            </div>
            {isVisible && suggestionListContent}
        </div>
    );
};

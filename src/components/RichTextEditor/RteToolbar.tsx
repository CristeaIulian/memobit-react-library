import React from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { Icon } from '../Icon';
import { Tooltip } from '../Tooltip';

import { getAdvancedButtons, getHistoryButtons, getToolbarButtons, HEADING_LEVELS } from './helpers';

interface RteToolbarProps {
    advanced: boolean;
    isActive: (command: string) => boolean;
    exec: (command: string, value?: string) => void;
    applyHeading: (level: number) => void;
    insertTaskList: () => void;
    openLinkPrompt: () => void;
    insertTable: () => void;
    undo: () => void;
    redo: () => void;
}

export const RteToolbar: React.FC<RteToolbarProps> = ({ advanced, isActive, exec, applyHeading, insertTaskList, openLinkPrompt, insertTable, undo, redo }) => {
    const t = useMessages(libMessages);
    return (
        <div className="rte-toolbar">
            <div className="rte-toolbar-group">
                {getHistoryButtons(t).map(btn => (
                    <Tooltip title={btn.title} key={btn.command}>
                        <button
                            type="button"
                            className="rte-toolbar-btn"
                            onMouseDown={e => {
                                e.preventDefault();
                                if (btn.command === 'undo') undo();
                                else redo();
                            }}
                        >
                            {btn.label}
                        </button>
                    </Tooltip>
                ))}
            </div>

            <div className="rte-toolbar-divider" />

            <div className="rte-toolbar-group">
                {getToolbarButtons(t).map(btn => (
                    <Tooltip title={btn.title} key={btn.command}>
                        <button
                            type="button"
                            className={`rte-toolbar-btn ${isActive(btn.command) ? 'rte-toolbar-btn--active' : ''}`}
                            onMouseDown={e => {
                                e.preventDefault();
                                exec(btn.command, btn.value);
                            }}
                        >
                            {btn.label}
                        </button>
                    </Tooltip>
                ))}

                <Tooltip title={t.rteTaskList}>
                    <button
                        type="button"
                        className="rte-toolbar-btn"
                        onMouseDown={e => {
                            e.preventDefault();
                            insertTaskList();
                        }}
                    >
                        <Icon name="checkmark" /> {t.rteList}
                    </button>
                </Tooltip>
            </div>

            <div className="rte-toolbar-divider" />

            <div className="rte-toolbar-group">
                {HEADING_LEVELS.map(level => (
                    <Tooltip title={t.rteHeading(level)} key={level}>
                        <button
                            type="button"
                            className={`rte-toolbar-btn rte-toolbar-btn--heading ${isActive(`h${level}`) ? 'rte-toolbar-btn--active' : ''}`}
                            onMouseDown={e => {
                                e.preventDefault();
                                applyHeading(level);
                            }}
                        >
                            H{level}
                        </button>
                    </Tooltip>
                ))}
            </div>

            <div className="rte-toolbar-divider" />

            <div className="rte-toolbar-group">
                <Tooltip title={t.rteInsertLink}>
                    <button
                        type="button"
                        className="rte-toolbar-btn"
                        onMouseDown={e => {
                            e.preventDefault();
                            openLinkPrompt();
                        }}
                    >
                        <Icon name="link" /> {t.rteLink}
                    </button>
                </Tooltip>
            </div>

            {advanced && (
                <>
                    <div className="rte-toolbar-divider" />
                    <div className="rte-toolbar-group">
                        {getAdvancedButtons(t).map(btn => (
                            <Tooltip title={btn.title} key={btn.command + (btn.value ?? '')}>
                                <button
                                    type="button"
                                    className={`rte-toolbar-btn ${isActive(btn.value ?? btn.command) ? 'rte-toolbar-btn--active' : ''}`}
                                    onMouseDown={e => {
                                        e.preventDefault();
                                        exec(btn.command, btn.value);
                                    }}
                                >
                                    {btn.label}
                                </button>
                            </Tooltip>
                        ))}
                        <Tooltip title={t.rteInsertTable}>
                            <button
                                type="button"
                                className="rte-toolbar-btn"
                                onMouseDown={e => {
                                    e.preventDefault();
                                    insertTable();
                                }}
                            >
                                {t.rteTable}
                            </button>
                        </Tooltip>
                    </div>
                </>
            )}
        </div>
    );
};

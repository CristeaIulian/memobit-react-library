import React, { RefObject } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useMessages } from '../../hooks/useLanguage';
import { Tooltip } from '../Tooltip';

import { TableToolbarPos } from './hooks/useTableOps';

interface RteTableToolbarProps {
    pos: TableToolbarPos;
    toolbarRef: RefObject<HTMLDivElement | null>;
    addRowAbove: () => void;
    addRowBelow: () => void;
    removeRow: () => void;
    addColumnLeft: () => void;
    addColumnRight: () => void;
    removeColumn: () => void;
    deleteTable: () => void;
}

export const RteTableToolbar: React.FC<RteTableToolbarProps> = ({
    pos,
    toolbarRef,
    addRowAbove,
    addRowBelow,
    removeRow,
    addColumnLeft,
    addColumnRight,
    removeColumn,
    deleteTable,
}) => {
    const t = useMessages(libMessages);
    return (
        <div ref={toolbarRef} className="rte-table-toolbar" style={{ top: pos.top, left: pos.left }} onMouseDown={e => e.preventDefault()}>
            <div className="rte-table-toolbar-group">
                <Tooltip title={t.rteRowAbove}>
                    <button type="button" className="rte-table-toolbar-btn" onClick={addRowAbove}>
                        ↑ {t.rteRow}
                    </button>
                </Tooltip>
                <Tooltip title={t.rteRowBelow}>
                    <button type="button" className="rte-table-toolbar-btn" onClick={addRowBelow}>
                        ↓ {t.rteRow}
                    </button>
                </Tooltip>
                <Tooltip title={t.rteRowRemove}>
                    <button type="button" className="rte-table-toolbar-btn rte-table-toolbar-btn--danger" onClick={removeRow}>
                        − {t.rteRow}
                    </button>
                </Tooltip>
            </div>
            <div className="rte-table-toolbar-divider" />
            <div className="rte-table-toolbar-group">
                <Tooltip title={t.rteColLeft}>
                    <button type="button" className="rte-table-toolbar-btn" onClick={addColumnLeft}>
                        ← {t.rteCol}
                    </button>
                </Tooltip>
                <Tooltip title={t.rteColRight}>
                    <button type="button" className="rte-table-toolbar-btn" onClick={addColumnRight}>
                        → {t.rteCol}
                    </button>
                </Tooltip>
                <Tooltip title={t.rteColRemove}>
                    <button type="button" className="rte-table-toolbar-btn rte-table-toolbar-btn--danger" onClick={removeColumn}>
                        − {t.rteCol}
                    </button>
                </Tooltip>
            </div>
            <div className="rte-table-toolbar-divider" />
            <div className="rte-table-toolbar-group">
                <Tooltip title={t.rteTableDelete}>
                    <button type="button" className="rte-table-toolbar-btn rte-table-toolbar-btn--danger" onClick={deleteTable}>
                        ✕ {t.rteTable}
                    </button>
                </Tooltip>
            </div>
        </div>
    );
};

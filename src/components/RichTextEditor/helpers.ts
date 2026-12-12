import type { LibMessages } from '../../contexts/LanguageContext/libMessages';

export interface ToolbarButton {
    command: string;
    value?: string;
    label: string;
    title: string;
    isAdvanced?: boolean;
}

export const getToolbarButtons = (t: LibMessages): ToolbarButton[] => [
    { command: 'bold', label: 'B', title: t.rteBold },
    { command: 'italic', label: 'I', title: t.rteItalic },
    { command: 'underline', label: 'U', title: t.rteUnderline },
    { command: 'insertUnorderedList', label: `• ${t.rteList}`, title: t.rteBulletList },
    { command: 'insertOrderedList', label: `1. ${t.rteList}`, title: t.rteNumberedList },
];

export const getHistoryButtons = (t: LibMessages): ToolbarButton[] => [
    { command: 'undo', label: `↩ ${t.rteUndo}`, title: t.rteUndoHint },
    { command: 'redo', label: `↪ ${t.rteRedo}`, title: t.rteRedoHint },
];

export const HEADING_LEVELS = [1, 2, 3, 4, 5, 6];

export const getAdvancedButtons = (t: LibMessages): ToolbarButton[] => [
    { command: 'formatBlock', value: 'pre', label: t.rteCodeBlock, title: t.rteCodeBlock, isAdvanced: true },
];

/**
 * Builds a new `<tr>` with `colCount` editable cells. Used when inserting
 * rows into an existing `<table>` element from the RichTextEditor.
 */
export const makeTableRow = (colCount: number, cellText: string): HTMLTableRowElement => {
    const tr = document.createElement('tr');
    for (let i = 0; i < colCount; i++) {
        const td = document.createElement('td');
        td.setAttribute('contenteditable', 'true');
        td.textContent = cellText;
        tr.appendChild(td);
    }
    return tr;
};

export const buildDefaultTableHtml = (t: LibMessages): string => {
    const header = [1, 2, 3].map(index => `<th contenteditable="true">${t.rteHeader} ${index}</th>`).join('');
    const row = `<tr>${`<td contenteditable="true">${t.rteCell}</td>`.repeat(3)}</tr>`;
    return `
            <table class="rte-table">
                <thead>
                    <tr>${header}</tr>
                </thead>
                <tbody>
                    ${row}
                    ${row}
                </tbody>
            </table><p><br></p>
        `;
};

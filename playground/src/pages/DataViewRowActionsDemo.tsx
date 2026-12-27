import { useState } from 'react';

import { Button, DataView, type DataViewColumn, InputSearch } from '../../../src';

interface Plant {
    id: number;
    name: string;
    room: string;
    light: string;
    watering: string;
    repotted: string;
    notes: string;
}

const plants: Plant[] = [
    { id: 1, name: 'Monstera', room: 'Living room', light: 'Bright, indirect', watering: 'Every 8 days', repotted: '2024-03-02', notes: 'New leaf in May' },
    { id: 2, name: 'Snake plant', room: 'Bedroom', light: 'Any', watering: 'Every 21 days', repotted: '2024-03-02', notes: 'Hard to get wrong' },
    { id: 3, name: 'Boston fern', room: 'Bathroom', light: 'Shade', watering: 'Every 3 days', repotted: '2024-04-18', notes: 'Likes the steam' },
    { id: 4, name: 'Lemon tree', room: 'Balcony', light: 'Full sun', watering: 'Every 4 days', repotted: '2024-05-27', notes: 'Indoors from October' },
];

const rowActions = () => (
    <>
        <Button size="small" icon="edit">
            Edit
        </Button>
        <Button size="small" icon="duplicates">
            Duplicate
        </Button>
        <Button size="small" icon="checkmark" variant="success">
            Watered
        </Button>
        <Button size="small" icon="delete" variant="danger">
            Delete
        </Button>
    </>
);

export const DataViewRowActionsDemo = () => {
    const [search, setSearch] = useState('');

    const columns: DataViewColumn<Plant>[] = [
        { key: 'name', header: 'Plant', sortable: true, filter: <InputSearch placeholder="Filter…" value={search} onChange={setSearch} /> },
        { key: 'room', header: 'Room', sortable: true },
        { key: 'light', header: 'Light', minWidth: 160 },
        { key: 'watering', header: 'Watering', minWidth: 160 },
        { key: 'repotted', header: 'Repotted', minWidth: 160 },
        { key: 'notes', header: 'Notes', minWidth: 240 },
    ];

    return (
        <section className="page-section">
            <h2>Rows with Many Buttons</h2>
            <p>
                The buttons always stay on one line. Where the table is wider than its card it scrolls sideways, and on desktop and tablet the buttons stay in
                sight. On a phone they scroll along with the row.
            </p>
            <div className="showcase-group">
                <div className="component-group">
                    <DataView<Plant>
                        columns={columns}
                        data={plants.filter(plant => plant.name.toLowerCase().includes(search.toLowerCase()))}
                        rowKey={row => row.id}
                        pinnedIds={[3]}
                        selectable
                        actionsWidth={120}
                        actions={rowActions}
                        onRowClick={() => undefined}
                    />
                </div>
                <div className="component-group">
                    <h3>With a timeline</h3>
                    <DataView<Plant>
                        columns={columns.filter(column => column.key !== 'repotted')}
                        data={plants}
                        rowKey={row => row.id}
                        timeline={{ dateAccessor: row => row.repotted, idAccessor: row => row.id }}
                        actions={rowActions}
                        onRowClick={() => undefined}
                    />
                </div>
            </div>
        </section>
    );
};

import { FC, useState } from 'react';

import { AppFrame, AppNavItem, IconName, PageShell } from '../../../src';

interface DemoSection {
    id: string;
    label: string;
    icon: IconName;
}

const SECTIONS: DemoSection[] = [
    { id: 'metrics', label: 'Metrics', icon: 'chart' },
    { id: 'body', label: 'Body map', icon: 'user' },
    { id: 'reports', label: 'Reports', icon: 'file' },
    { id: 'contexts', label: 'Contexts', icon: 'context' },
];

/** Every section shows the same chrome; only the page's own parts differ, so switching sections shows whether anything shared moves. */
const DemoPage: FC<{ section: DemoSection }> = ({ section }) => {
    const [query, setQuery] = useState('');
    const [mode, setMode] = useState('cards');
    const isRich = section.id === 'metrics' || section.id === 'reports';

    return (
        <PageShell
            title={section.label}
            heading={isRich ? '12 metrics tracked' : undefined}
            primaryAction={isRich ? { id: 'run', label: 'Run Anomaly Detection', icon: 'search', variant: 'warning', onClick: () => undefined } : undefined}
            actions={section.id === 'reports' ? [{ id: 'export', label: 'Export', icon: 'download', onClick: () => undefined }] : undefined}
            search={section.id !== 'body' ? { value: query, onChange: setQuery } : undefined}
            view={isRich ? { modes: ['cards', 'table'], value: mode, onChange: setMode } : undefined}
        >
            <p>{section.label} content</p>
        </PageShell>
    );
};

export const PageShellPage: FC = () => {
    const [current, setCurrent] = useState(SECTIONS[0].id);
    const section = SECTIONS.find(item => item.id === current) ?? SECTIONS[0];
    const nav: AppNavItem[] = SECTIONS.map(item => ({ ...item, isActive: item.id === current, onSelect: () => setCurrent(item.id) }));

    return (
        <AppFrame
            app={{ name: 'Demo app', icon: 'heart' }}
            nav={nav}
            menuItems={[{ label: 'Settings', icon: 'settings', onClick: () => undefined, isActive: false }]}
        >
            {/* A new shell per section, as a router mounts one per page. */}
            <DemoPage key={section.id} section={section} />
        </AppFrame>
    );
};

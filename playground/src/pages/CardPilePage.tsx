import React from 'react';

import { Badge, Card, CardPile } from '../../../src';

const PEOPLE = [
    { name: 'Ana', due: 4 },
    { name: 'Mihai', due: 1 },
    { name: 'Ioana', due: 3 },
    { name: 'Radu', due: 7 },
    { name: 'Elena', due: 2 },
];

const rowStyle: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 'var(--spacing-16)' };

const personCards = PEOPLE.map(person => (
    <Card key={person.name} title={person.name}>
        {person.due} checkups due
    </Card>
));

export const CardPilePage: React.FC = () => (
    <div className="card-pile-page">
        <h1>Card Pile</h1>
        <p>Cards that belong together, kept as one pile. A tap bursts it open into the cards; another gathers them back.</p>

        <section className="page-section">
            <h2>Among other cards</h2>
            <div className="showcase-group">
                <div style={rowStyle}>
                    <div style={{ flex: '1 1 var(--spacing-300)' }}>
                        <Card title="Garage">2 papers expiring</Card>
                    </div>
                    <CardPile
                        icon="users"
                        title="Checkups"
                        hint={`${PEOPLE.length} people`}
                        closeLabel="Close Checkups"
                        summary={PEOPLE.map(person => (
                            <span key={person.name}>
                                {person.name}{' '}
                                <Badge variant="warning" size="small">
                                    {person.due}
                                </Badge>
                            </span>
                        ))}
                    >
                        {personCards}
                    </CardPile>
                    <div style={{ flex: '1 1 var(--spacing-300)' }}>
                        <Card title="Tasks">5 overdue</Card>
                    </div>
                </div>
            </div>
        </section>

        <section className="page-section">
            <h2>Title only, narrower cards</h2>
            <div className="showcase-group" style={{ '--card-pile-card-width': 'var(--spacing-200)' } as React.CSSProperties}>
                <CardPile title="Checkups">{personCards}</CardPile>
            </div>
        </section>

        <section className="page-section">
            <h2>Open from the start</h2>
            <div className="showcase-group">
                <CardPile title="Checkups" hint={`${PEOPLE.length} people`} defaultOpen>
                    {personCards}
                </CardPile>
            </div>
        </section>
    </div>
);

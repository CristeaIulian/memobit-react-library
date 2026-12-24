import React, { useState } from 'react';

import { Button, ConfirmDialog } from '../../../src';

export const ConfirmDialogPage: React.FC = () => {
    const [isConfirmDialogOpen, setConfirmDialogOpen] = useState<boolean>(false);
    const [isConfirmDialogOpen2, setConfirmDialogOpen2] = useState<boolean>(false);
    const [isCancelFirstOpen, setCancelFirstOpen] = useState<boolean>(false);
    const [isPortalDialogOpen, setPortalDialogOpen] = useState<boolean>(false);

    return (
        <div className="confirm-dialog-page">
            <h1>Confirm Dialog Component</h1>
            <p>A confirmation dialog component for user confirmations.</p>

            <section className="page-section">
                <h2>Basic Confirm Dialog</h2>

                <div className="showcase-group">
                    <h3>ConfirmDialog</h3>
                    <div className="component-group">
                        <ConfirmDialog
                            message="this is the message"
                            isOpen={isConfirmDialogOpen}
                            title="this is the title"
                            confirm={{ text: 'Confirm', onClick: () => setConfirmDialogOpen(false) }}
                            cancel={{ text: 'Cancel', onClick: () => setConfirmDialogOpen(false) }}
                        />
                        <Button onClick={() => setConfirmDialogOpen(true)}>Show Confirm Dialog</Button>
                    </div>
                </div>

                <div className="showcase-group">
                    <h3>ConfirmDialog with custom button props</h3>
                    <div className="component-group">
                        <ConfirmDialog
                            message="this is the message"
                            isOpen={isConfirmDialogOpen2}
                            title="this is the title"
                            confirm={{ text: 'Ok', icon: 'checkmark', variant: 'warning', onClick: () => setConfirmDialogOpen2(false) }}
                            cancel={{ text: 'Abort', icon: 'clear', variant: 'info', onClick: () => setConfirmDialogOpen2(false) }}
                        />
                        <Button onClick={() => setConfirmDialogOpen2(true)}>Show Confirm Dialog</Button>
                    </div>
                </div>

                <div className="showcase-group">
                    <h3>Keyboard: Enter presses the selected button, Left and Right move between them</h3>
                    <div className="component-group">
                        <ConfirmDialog
                            message="This cannot be undone, so Cancel is selected first."
                            isOpen={isCancelFirstOpen}
                            title="Delete permanently?"
                            defaultButton="cancel"
                            confirm={{ text: 'Delete', icon: 'delete', onClick: () => setCancelFirstOpen(false) }}
                            cancel={{ onClick: () => setCancelFirstOpen(false) }}
                        />
                        <Button onClick={() => setCancelFirstOpen(true)}>Show Dialog With Cancel Selected</Button>
                    </div>
                </div>

                <div className="showcase-group">
                    <h3>Portal Rendering</h3>
                    <div className="component-group">
                        <ConfirmDialog
                            message="This dialog renders through a portal."
                            isOpen={isPortalDialogOpen}
                            title="Portal confirm"
                            usePortal
                            confirm={{ text: 'Continue', icon: 'checkmark', variant: 'success', onClick: () => setPortalDialogOpen(false) }}
                            cancel={{ text: 'Cancel', icon: 'clear', onClick: () => setPortalDialogOpen(false) }}
                        />
                        <Button onClick={() => setPortalDialogOpen(true)}>Show Portal Confirm Dialog</Button>
                    </div>
                </div>
            </section>
        </div>
    );
};

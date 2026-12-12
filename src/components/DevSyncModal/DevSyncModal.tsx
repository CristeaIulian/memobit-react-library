import { type ReactElement, useCallback, useEffect, useState } from 'react';

import { type LibMessages, libMessages } from '../../contexts/LanguageContext/libMessages';
import { formatBytes } from '../../helpers/Format';
import { buildRequestHeaders, HttpMethod } from '../../helpers/Http';
import { useAuth } from '../../hooks/useAuth';
import { useMessages } from '../../hooks/useLanguage';
import { Checkbox } from '../Checkbox';
import { Modal } from '../Modal';
import { ProgressBar } from '../ProgressBar';

import './DevSyncModal.scss';

interface DevSyncModalProps {
    isOpen: boolean;
    onClose: () => void;
}

/** The uploaded-files part of a pull (ProdSyncFiles::pull). */
interface FilesSummary {
    filesDownloaded: number;
    filesRemoved: number;
    filesUnchanged: number;
    bytesDownloaded: number;
    /** false when prod has no data-files folder for this app; nothing local was touched. */
    filesOnProd: boolean;
}

/** What the framework's devSync/pull reports back (ProdSync::pull). */
interface PullSummary {
    tables: number;
    rows: number;
    skippedTables: string[];
    unmatchedUsers: string[];
    structure: boolean;
    durationMs: number;
    files?: FilesSummary;
}

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}

type Phase = 'idle' | 'pulling' | 'done';

const formatDuration = (ms: number): string => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

const describeFiles = (files: FilesSummary, t: LibMessages): string =>
    files.filesOnProd
        ? t.devSyncFilesSummary(files.filesDownloaded, formatBytes(files.bytesDownloaded, 1), files.filesUnchanged, files.filesRemoved)
        : t.devSyncNoProdFiles;

/**
 * Local dev only: replaces this app's local data with a copy from prod, through the
 * framework's devSync/pull (which the framework routes only when APP_ENV is development).
 */
export function DevSyncModal({ isOpen, onClose }: DevSyncModalProps): ReactElement {
    const t = useMessages(libMessages);
    const { config } = useAuth();
    const [withStructure, setWithStructure] = useState(false);
    const [withFiles, setWithFiles] = useState(false);
    const [phase, setPhase] = useState<Phase>('idle');
    const [isConfigured, setIsConfigured] = useState<boolean | undefined>();
    const [summary, setSummary] = useState<PullSummary | undefined>();
    const [error, setError] = useState<string | undefined>();

    const request = useCallback(
        async <T,>(path: string, method: HttpMethod, body?: Record<string, unknown>): Promise<T | undefined> => {
            const response = await fetch(`${config.apiBaseUrl}${path}`, {
                method,
                credentials: 'include',
                headers: buildRequestHeaders(method),
                body: body ? JSON.stringify(body) : undefined,
            });
            const data = (await response.json().catch(() => ({}))) as ApiResponse<T>;
            if (!response.ok || !data.success) {
                throw new Error(data.error || t.devSyncRequestFailed(response.status));
            }
            return data.data;
        },
        [config.apiBaseUrl, t]
    );

    useEffect(() => {
        if (!isOpen) return;
        setPhase('idle');
        setSummary(undefined);
        setError(undefined);
        request<{ configured: boolean }>('/devSync/status', HttpMethod.Get)
            .then(status => setIsConfigured(Boolean(status?.configured)))
            .catch(() => {
                setIsConfigured(false);
                setError(t.devSyncUnavailable);
            });
    }, [isOpen, request, t]);

    const handlePull = async () => {
        setPhase('pulling');
        setError(undefined);
        try {
            setSummary(await request<PullSummary>('/devSync/pull', HttpMethod.Post, { structure: withStructure, files: withFiles }));
            setPhase('done');
        } catch (pullError) {
            setError(pullError instanceof Error ? pullError.message : t.devSyncFailed);
            setPhase('idle');
        }
    };

    const isPulling = phase === 'pulling';
    const handleClose = () => {
        if (!isPulling) onClose();
    };

    const primary =
        phase === 'done'
            ? { text: t.devSyncReload, icon: 'synchronize' as const, variant: 'info' as const, onClick: () => window.location.reload() }
            : { text: t.devSyncPull, icon: 'download' as const, variant: 'info' as const, onClick: handlePull, disabled: isPulling || !isConfigured };

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={t.accountPullProd}
            titleIcon="synchronize"
            size="small"
            primary={primary}
            secondary={{ text: t.close, variant: 'plain', onClick: handleClose, disabled: isPulling }}
        >
            <div className="DevSyncModal">
                <p className="DevSyncModal_hint">{t.devSyncHint}</p>

                <div className="DevSyncModal_options">
                    <Checkbox label={t.devSyncStructure} checked={withStructure} disabled={isPulling || phase === 'done'} onChange={setWithStructure} />
                    <p className="DevSyncModal_optionHint">{withStructure ? t.devSyncStructureOn : t.devSyncStructureOff}</p>
                </div>

                <div className="DevSyncModal_options">
                    <Checkbox label={t.devSyncFiles} checked={withFiles} disabled={isPulling || phase === 'done'} onChange={setWithFiles} />
                    <p className="DevSyncModal_optionHint">{withFiles ? t.devSyncFilesOn : t.devSyncFilesOff}</p>
                </div>

                {isConfigured === false && !error && <p className="DevSyncModal_warning">{t.devSyncNoKey}</p>}

                {isPulling && <ProgressBar value={100} striped animated showPercentage={false} label={t.devSyncPulling} />}

                {error && <p className="DevSyncModal_error">{error}</p>}

                {summary && (
                    <div className="DevSyncModal_summary">
                        <p className="DevSyncModal_success">{t.devSyncCopied(summary.rows, summary.tables, formatDuration(summary.durationMs))}</p>
                        {summary.files && <p className="DevSyncModal_hint">{describeFiles(summary.files, t)}</p>}
                        {summary.skippedTables.length > 0 && <p className="DevSyncModal_warning">{t.devSyncSkipped(summary.skippedTables.join(', '))}</p>}
                        {summary.unmatchedUsers.length > 0 && <p className="DevSyncModal_warning">{t.devSyncUnmatched(summary.unmatchedUsers.join(', '))}</p>}
                    </div>
                )}
            </div>
        </Modal>
    );
}

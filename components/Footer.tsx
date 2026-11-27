import React from 'react';
import type { SyncStatus } from '../types';
import { SyncIcon, CheckCircleIcon, XCircleIcon } from './icons';

interface FooterProps {
    syncStatus: SyncStatus;
    lastSyncTime: Date | null;
    pendingCount?: number;
}

const SyncIndicator: React.FC<{ status: SyncStatus }> = ({ status }) => {
    switch (status) {
        case 'syncing':
            return <SyncIcon className="animate-spin text-accent" />;
        case 'success':
            return <CheckCircleIcon className="text-success" />;
        case 'error':
            return <XCircleIcon className="text-error" />;
        default:
            return null;
    }
};

export const Footer: React.FC<FooterProps> = ({ syncStatus, lastSyncTime, pendingCount = 0 }) => {
    const getStatusText = () => {
        switch (syncStatus) {
            case 'syncing':
                return 'Синхронизация...';
            case 'success':
                return `Синхронизировано`;
            case 'error':
                return 'Ошибка синхронизации';
            default:
                return 'Синхронизация в ожидании';
        }
    };
    
    const formatTime = (date: Date | null) => {
        if (!date) return '';
        return `в ${date.toLocaleTimeString('ru-RU')}`;
    }

    return (
        <footer className="bg-base text-text-secondary p-3 sticky bottom-0 z-10 border-t border-border-color">
            <div className="flex items-center justify-between max-w-screen-2xl mx-auto w-full px-4 md:px-6 flex-wrap gap-x-4 gap-y-1">
                <div className="flex items-center gap-4 text-sm">
                    <span>&copy; {new Date().getFullYear()} HR Manager PRO.</span>
                    {pendingCount > 0 && (
                        <span className="bg-accent/10 text-accent px-2 py-0.5 rounded-full text-[10px] font-bold border border-accent/20 animate-pulse">
                            Ожидает: {pendingCount}
                        </span>
                    )}
                </div>
                <div className="text-sm flex items-center gap-2" title={getStatusText()}>
                    <SyncIndicator status={syncStatus} />
                    <span>
                      {getStatusText()} {syncStatus === 'success' && formatTime(lastSyncTime)}
                    </span>
                </div>
            </div>
        </footer>
    );
};
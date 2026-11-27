
import { useState, useEffect, useCallback } from 'react';
import type { ToastMessage } from '../types';
import { processQueue } from '../services/syncService';
import { db } from '../services/db';
import { useLiveQuery } from 'dexie-react-hooks';

type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';
type AddToast = (message: string, type: ToastMessage['type']) => void;

export const useSync = (
  syncWithGoogleSheet: () => Promise<{ addedCount: number; updatedCount: number; deletedCount: number }>,
  isAppReady: boolean,
  addToast: AddToast,
) => {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  const pendingCount = useLiveQuery(() => db.pendingActions.count(), [], 0);

  const handleSync = useCallback(async () => {
    setSyncStatus('syncing');
    try {
      // Step 1: Push local changes
      const { success, failed } = await processQueue();
      if (failed > 0) {
        addToast(`Очередь: ${success} успешно, ${failed} не удалось.`, 'warning');
      }

      // Step 2: Pull remote changes
      const { addedCount, updatedCount, deletedCount } = await syncWithGoogleSheet();
      
      const syncMsg = `Синхронизация: +${addedCount}, ~${updatedCount}, -${deletedCount}`;
      addToast(syncMsg, 'success');
      
      setSyncStatus('success');
      setLastSyncTime(new Date());
    } catch (error) {
      console.error('Sync error:', error);
      addToast('Ошибка синхронизации', 'error');
      setSyncStatus('error');
    }
  }, [syncWithGoogleSheet, addToast]);

  // Auto-sync interval (every 60 seconds)
  useEffect(() => {
    if (!isAppReady) return;

    const timer = setInterval(() => {
      handleSync();
    }, 60000);

    return () => clearInterval(timer);
  }, [isAppReady, handleSync]);

  return {
    syncStatus,
    lastSyncTime,
    pendingCount,
    handleSync,
  };
};

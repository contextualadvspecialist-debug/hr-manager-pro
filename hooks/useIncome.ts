
import { useState, useCallback, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../services/db';
import type { IncomeRecord, SyncStatus } from '../types';
import { fetchGoogleSheetCsv } from '../services/googleSheetSync';

export const useIncome = () => {
    const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
    const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
    const didRunInitialSync = useRef(false);

    const incomeData = useLiveQuery(() => db.income.toArray(), []);

    const syncIncomeData = useCallback(async () => {
        setSyncStatus('syncing');
        const baseUrl = import.meta.env.VITE_INCOME_SHEET_URL?.trim() || '';

        try {
            if (!baseUrl) {
                throw new Error('VITE_INCOME_SHEET_URL is not configured. Check .env.local');
            }
            const separator = baseUrl.includes('?') ? '&' : '?';
            const sheetUrl = `${baseUrl}${separator}_=${new Date().getTime()}`;
            // Use multi-proxy fetcher
            const csvData = await fetchGoogleSheetCsv(sheetUrl);

            const { parseIncomeDataFromCsv } = await import('../utils/parser');
            const incomeRecords = parseIncomeDataFromCsv(csvData);

            await db.transaction('rw', db.income, async () => {
                // 1. Clear all existing income data to ensure a fresh sync.
                await db.income.clear();

                // 2. Prepare new records with composite IDs.
                const recordsToAdd = incomeRecords.map(record => ({
                    ...record,
                    id: `${record.fullName}+${record.date}`
                }));

                // 3. Add all parsed records from the sheet.
                if (recordsToAdd.length > 0) {
                    await db.income.bulkAdd(recordsToAdd);
                }
            });

            setSyncStatus('success');
            setLastSyncTime(new Date());
            return { addedCount: incomeRecords.length };
        } catch (error) {
            console.error("Error during Income Google Sheet sync:", error);
            setSyncStatus('error');
            throw error;
        }
    }, []);

    useEffect(() => {
      // Trigger the initial sync only once when the hook is first used.
      if (!didRunInitialSync.current) {
        syncIncomeData();
        didRunInitialSync.current = true;
      }
    }, [syncIncomeData]);
    
    return {
        incomeData: incomeData || [],
        syncStatus,
        lastSyncTime,
        syncIncomeData,
    };
};

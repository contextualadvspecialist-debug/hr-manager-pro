
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../services/db';
import type { Tariff, SyncStatus, TariffSortConfig } from '../types';
import { fetchGoogleSheetCsv } from '../services/googleSheetSync';

export const useTariffs = (addToast: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void) => {
    const [filters, setFilters] = useState<{ city: string | null; leadType: string | null; }>({ city: null, leadType: null });
    const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
    const [sortConfig, setSortConfig] = useState<TariffSortConfig>({ key: 'ratePerOrder', direction: 'descending' });
    const didInitialSync = useRef(false);
    
    const query = useMemo(() => {
        return async () => {
            let collection = db.tariffs.toCollection();
            if (filters.city) {
                collection = collection.filter(t => t.city === filters.city);
            }
            if (filters.leadType) {
                collection = collection.filter(t => t.leadType === filters.leadType);
            }
            const filteredArray = await collection.toArray();

            if (sortConfig) {
                filteredArray.sort((a, b) => {
                    const aVal = a[sortConfig.key];
                    const bVal = b[sortConfig.key];
        
                    if (aVal == null && bVal == null) return 0;
                    if (aVal == null) return 1;
                    if (bVal == null) return -1;
                    
                    let comparison = 0;
                    if (typeof aVal === 'number' && typeof bVal === 'number') {
                        if (aVal > bVal) comparison = 1;
                        else if (aVal < bVal) comparison = -1;
                    } else if (typeof aVal === 'string' && typeof bVal === 'string') {
                        comparison = aVal.localeCompare(bVal, 'ru');
                    }

                    return sortConfig.direction === 'descending' ? comparison * -1 : comparison;
                });
            }

            return filteredArray;
        };
    }, [filters, sortConfig]);

    const tariffs = useLiveQuery(query, [filters, sortConfig], []);

    const filterOptions = useLiveQuery(async () => {
        const allTariffs = await db.tariffs.toArray();
        // FIX: The spread syntax `[...new Set(iterable)]` can lead to `unknown[]` type inference in some TypeScript configurations.
        // Replaced with `Array.from()` which has more reliable type inference and correctly produces a `string[]`.
        let cities: string[] = Array.from(new Set(allTariffs.map(t => t.city)));
        cities.sort((a, b) => a.localeCompare(b, 'ru'));
        const leadTypes = Array.from(new Set(allTariffs.map(t => t.leadType))).sort();
        return { cities, leadTypes };
    }, [], { cities: [], leadTypes: [] });

    const syncTariffsData = useCallback(async () => {
        setSyncStatus('syncing');
        const baseUrl = import.meta.env.VITE_TARIFFS_SHEET_URL?.trim() || '';

        try {
            if (!baseUrl) {
                throw new Error('VITE_TARIFFS_SHEET_URL is not configured. Check .env.local');
            }
            const separator = baseUrl.includes('?') ? '&' : '?';
            const sheetUrl = `${baseUrl}${separator}_=${new Date().getTime()}`;
            // Use multi-proxy fetcher
            const csvData = await fetchGoogleSheetCsv(sheetUrl);
            
            const { parseTariffsFromCsv } = await import('../utils/parser');
            const newTariffs = parseTariffsFromCsv(csvData);

            await db.transaction('rw', db.tariffs, async () => {
                await db.tariffs.clear();
                await db.tariffs.bulkAdd(newTariffs);
            });
            
            addToast(`Тарифы успешно синхронизированы. Загружено ${newTariffs.length} записей.`, 'success');
            setSyncStatus('success');
        } catch (error) {
            console.error("Error syncing tariffs:", error);
            addToast('Не удалось синхронизировать тарифы.', 'error');
            setSyncStatus('error');
        }
    }, [addToast]);
    
    useEffect(() => {
        const checkForInitialData = async () => {
            if (didInitialSync.current) return;
            
            const count = await db.tariffs.count();
            if (count === 0) {
                didInitialSync.current = true;
                await syncTariffsData();
            }
        };
        checkForInitialData();
    }, [syncTariffsData]);


    return {
        tariffs: tariffs || [],
        filters,
        setFilters,
        filterOptions,
        syncTariffsData,
        syncStatus,
        sortConfig,
        setSortConfig,
    };
};


import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../services/db';
import type { ScriptTemplate } from '../types';

export const useScripts = () => {
    // Use non-generic useLiveQuery and cast later to avoid type inference issues
    const scripts = useLiveQuery(() => db.scripts.toArray(), []);

    const addScript = useCallback(async (script: Omit<ScriptTemplate, 'id'>) => {
        await db.scripts.add(script);
    }, []);

    const updateScript = useCallback(async (id: number, updates: Partial<ScriptTemplate>) => {
        await db.scripts.update(id, updates);
    }, []);

    const deleteScript = useCallback(async (id: number) => {
        await db.scripts.delete(id);
    }, []);

    const resetToDefaults = useCallback(async (defaultScripts: Omit<ScriptTemplate, 'id'>[]) => {
        await db.transaction('rw', db.scripts, async () => {
            await db.scripts.clear();
            await db.scripts.bulkAdd(defaultScripts);
        });
    }, []);

    return {
        scripts: (scripts ?? []) as ScriptTemplate[],
        addScript,
        updateScript,
        deleteScript,
        resetToDefaults
    };
};

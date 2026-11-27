
import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../services/db';
import type { AIPreset } from '../types';

export const useAISettings = () => {
  const presets = useLiveQuery(() => db.aiPresets.toArray(), []);
  const activePreset = useLiveQuery(() => db.aiPresets.filter(p => p.isActive).first(), []);

  const addPreset = useCallback(async (preset: Omit<AIPreset, 'id'>) => {
    await db.transaction('rw', db.aiPresets, async () => {
      if (preset.isActive) {
        await db.aiPresets.where('isActive').equals(1).modify({ isActive: false }); // Dexie stores boolean as 1/0 indexed sometimes, but checking equals(true) works generally. Safety: explicitly set others to false.
        // Better approach: modify all to false if new one is active.
        await db.aiPresets.toCollection().modify({ isActive: false });
      }
      await db.aiPresets.add(preset);
    });
  }, []);

  const updatePreset = useCallback(async (id: number, updates: Partial<AIPreset>) => {
    await db.transaction('rw', db.aiPresets, async () => {
      if (updates.isActive) {
        await db.aiPresets.toCollection().modify({ isActive: false });
      }
      await db.aiPresets.update(id, updates);
    });
  }, []);

  const deletePreset = useCallback(async (id: number) => {
    await db.aiPresets.delete(id);
  }, []);

  const setActivePreset = useCallback(async (id: number) => {
    await db.transaction('rw', db.aiPresets, async () => {
      await db.aiPresets.toCollection().modify({ isActive: false });
      await db.aiPresets.update(id, { isActive: true });
    });
  }, []);

  return {
    presets: presets || [],
    activePreset,
    addPreset,
    updatePreset,
    deletePreset,
    setActivePreset
  };
};

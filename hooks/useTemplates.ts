
import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../services/db';
import type { MessageTemplate } from '../types';

export const useTemplates = () => {
    const templates = useLiveQuery(() => db.templates.toArray(), []);

    const saveTemplate = useCallback(async (key: string, content: string, meta?: { title: string; category: string; description?: string }) => {
        const template = await db.templates.where('key').equals(key).first();
        if (template && template.id) {
            await db.templates.update(template.id, { content });
        } else if (meta) {
            // Create new if not exists
            await db.templates.add({
                key,
                content,
                title: meta.title,
                category: meta.category as any,
                description: meta.description || ''
            });
        }
    }, []);

    const getTemplate = useCallback(async (key: string) => {
        return await db.templates.where('key').equals(key).first();
    }, []);

    return {
        templates: templates || [],
        saveTemplate,
        getTemplate
    };
};

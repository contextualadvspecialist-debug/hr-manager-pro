
import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../services/db';
import type { TimelineEventType, TimelineEvent } from '../types';

export const useTimeline = () => {
    
    // Fetch events for a specific contact, sorted by newest first
    const useContactTimeline = (contactId: number | undefined) => {
        return useLiveQuery(
            () => {
                if (!contactId) return [];
                return db.timelineEvents
                    .where('contactId')
                    .equals(contactId)
                    .reverse() // Sort by primary key desc (assuming auto-increment ID roughly correlates with time, or use .sortBy('timestamp'))
                    .sortBy('timestamp')
                    .then(events => events.reverse()); // Newest first
            },
            [contactId],
            []
        );
    };

    // Add a new event to the timeline
    const addEvent = useCallback(async (
        contactId: number | undefined,
        type: TimelineEventType,
        title: string,
        description?: string,
        metadata?: any
    ) => {
        if (!contactId) return;

        const event: TimelineEvent = {
            contactId,
            type,
            title,
            description,
            timestamp: new Date().toISOString(),
            metadata
        };

        await db.timelineEvents.add(event);
    }, []);

    // Add manual log entry
    const addManualLog = useCallback(async (contactId: number, content: string) => {
        await addEvent(contactId, 'manual_log', 'Ручная запись', content);
    }, [addEvent]);

    // Update an event (only description is editable usually)
    const updateEvent = useCallback(async (id: number, newDescription: string) => {
        await db.timelineEvents.update(id, { description: newDescription });
    }, []);

    // Delete an event
    const deleteEvent = useCallback(async (id: number) => {
        await db.timelineEvents.delete(id);
    }, []);

    return {
        useContactTimeline,
        addEvent,
        addManualLog,
        updateEvent,
        deleteEvent
    };
};


import { db } from './db';
import { uploadContactToGoogleSheet, deleteContactFromGoogleSheet, uploadTaskToGoogleSheet, deleteTaskFromGoogleSheet } from './googleSheetSync';
import type { Contact, Task, PendingAction } from '../types';

/**
 * Service to handle offline-first synchronization with Google Sheets.
 * All changes are first saved locally and added to a pending actions queue.
 */

/**
 * Adds an action to the synchronization queue.
 */
export const enqueueAction = async (
    type: PendingAction['type'],
    targetTable: PendingAction['targetTable'],
    payload: any
) => {
    await db.pendingActions.add({
        type,
        targetTable,
        payload,
        timestamp: new Date().toISOString(),
    });
};

/**
 * Processes the pending actions queue.
 * Returns the number of successfully processed actions.
 */
export const processQueue = async (): Promise<{ success: number; failed: number }> => {
    const actions = await db.pendingActions.orderBy('id').toArray();
    let successCount = 0;
    let failedCount = 0;

    for (const action of actions) {
        try {
            let result: { success: boolean; error?: string } = { success: false };

            if (action.targetTable === 'contacts') {
                if (action.type === 'CREATE' || action.type === 'UPDATE') {
                    result = await uploadContactToGoogleSheet(action.payload as Contact);
                } else if (action.type === 'DELETE') {
                    result = await deleteContactFromGoogleSheet(action.payload as string);
                }
            } else if (action.targetTable === 'tasks') {
                if (action.type === 'CREATE' || action.type === 'UPDATE') {
                    result = await uploadTaskToGoogleSheet(action.payload as Task);
                } else if (action.type === 'DELETE') {
                    result = await deleteTaskFromGoogleSheet(action.payload as number);
                }
            }

            if (result.success) {
                await db.pendingActions.delete(action.id!);
                successCount++;
            } else {
                console.error(`Sync action ${action.id} failed:`, result.error);
                failedCount++;
                // Stop processing to maintain order of operations
                break;
            }
        } catch (error) {
            console.error(`Error processing sync action ${action.id}:`, error);
            failedCount++;
            break;
        }
    }

    return { success: successCount, failed: failedCount };
};

/**
 * Higher-level CRUD operations that automatically handle queuing.
 */

export const syncService = {
    /**
     * Adds a contact locally and queues it for remote sync.
     */
    addContact: async (contact: Contact): Promise<number> => {
        // Add to local DB first
        const id = await db.contacts.add(contact);
        const savedContact = { ...contact, id };
        
        // Queue for sync
        await enqueueAction('CREATE', 'contacts', savedContact);
        
        // Try to process queue in background
        processQueue().catch(err => console.error('Background sync failed', err));
        
        return id as number;
    },

    /**
     * Updates a contact locally and queues it for remote sync.
     */
    updateContact: async (id: number, contact: Contact): Promise<void> => {
        // Update local DB
        await db.contacts.update(id, contact);
        const updatedContact = await db.contacts.get(id);
        
        if (updatedContact) {
            // Queue for sync
            await enqueueAction('UPDATE', 'contacts', updatedContact);
            
            // Try to process queue in background
            processQueue().catch(err => console.error('Background sync failed', err));
        }
    },

    /**
     * Deletes a contact locally and queues it for remote sync.
     */
    deleteContact: async (id: number, phoneNumber: string): Promise<void> => {
        // Delete local DB
        await db.contacts.delete(id);
        
        // Queue for sync (using phoneNumber as payload for deletion)
        await enqueueAction('DELETE', 'contacts', phoneNumber);
        
        // Try to process queue in background
        processQueue().catch(err => console.error('Background sync failed', err));
    },

    /**
     * Adds a task locally and queues it for remote sync.
     */
    addTask: async (task: Task): Promise<number> => {
        const id = await db.tasks.add(task);
        const savedTask = { ...task, id };
        await enqueueAction('CREATE', 'tasks', savedTask);
        processQueue().catch(err => console.error('Background sync failed', err));
        return id as number;
    },

    /**
     * Updates a task locally and queues it for remote sync.
     */
    updateTask: async (id: number, task: Task): Promise<void> => {
        await db.tasks.update(id, task);
        const updatedTask = await db.tasks.get(id);
        if (updatedTask) {
            await enqueueAction('UPDATE', 'tasks', updatedTask);
            processQueue().catch(err => console.error('Background sync failed', err));
        }
    },

    /**
     * Deletes a task locally and queues it for remote sync.
     */
    deleteTask: async (id: number): Promise<void> => {
        await db.tasks.delete(id);
        await enqueueAction('DELETE', 'tasks', id);
        processQueue().catch(err => console.error('Background sync failed', err));
    },

    /**
     * Returns the count of pending actions.
     */
    getPendingCount: async (): Promise<number> => {
        return await db.pendingActions.count();
    }
};

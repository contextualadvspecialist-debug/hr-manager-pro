import { useCallback, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../services/db';
import type { Task } from '../types';
import { syncService } from '../services/syncService';

export const useTasks = () => {
    const tasks = useLiveQuery(() => db.tasks.orderBy('dueDate').toArray()) || [];
    
    const pendingTasks = useLiveQuery(() => 
        db.tasks.where('status').equals('pending').sortBy('dueDate')
    ) || [];
    
    const completedTasks = useLiveQuery(() => 
        db.tasks.where('status').equals('completed').sortBy('updatedAt')
    ) || [];

    const tasksByContact = useMemo(() => {
        const map: Record<number, Task[]> = {};
        tasks.forEach(t => {
            if (!map[t.contactId]) map[t.contactId] = [];
            map[t.contactId].push(t);
        });
        return map;
    }, [tasks]);

    const getTasksByContact = (contactId: number) => {
        return db.tasks.where('contactId').equals(contactId).toArray();
    };

    const addTask = useCallback(async (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
        const now = new Date().toISOString();
        const newTask: Task = {
            ...taskData,
            createdAt: now,
            updatedAt: now,
        } as Task;

        return await syncService.addTask(newTask);
    }, []);

    const updateTask = useCallback(async (id: number, updates: Partial<Task>) => {
        const task = await db.tasks.get(id);
        if (!task) return;

        const updatedTask = {
            ...task,
            ...updates,
            updatedAt: new Date().toISOString(),
        };

        await syncService.updateTask(id, updatedTask);
    }, []);

    const deleteTask = useCallback(async (id: number) => {
        await syncService.deleteTask(id);
    }, []);

    const toggleTaskStatus = useCallback(async (id: number) => {
        const task = await db.tasks.get(id);
        if (task) {
            const newStatus = task.status === 'pending' ? 'completed' : 'pending';
            await updateTask(id, { status: newStatus });
        }
    }, [updateTask]);

    return {
        tasks,
        allTasks: tasks,
        pendingTasks,
        completedTasks,
        tasksByContact,
        getTasksByContact,
        addTask,
        updateTask,
        deleteTask,
        toggleTaskStatus,
    };
};

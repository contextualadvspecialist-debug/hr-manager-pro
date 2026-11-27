
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import saveAs from 'file-saver';
import { db } from '../services/db';
import type { Contact, SortConfig, FilterConfig, UsefulNote } from '../types';
import { fetchGoogleSheetCsv } from '../services/googleSheetSync';
import { enqueueAction, processQueue } from '../services/syncService';

const isActive = (contact: { status?: string }): boolean => {
    const lowerStatus = String(contact.status || '').toLowerCase();
    // A contact is considered active ONLY if their status is exactly 'активный'.
    // This is based on user feedback that only three statuses exist:
    // 'Создан', 'Приглашен в ХАБ', and 'Активный'.
    return lowerStatus === 'активный';
};

/**
 * A comprehensive hook to manage contacts state, including fetching, filtering,
 * sorting, pagination, and all CRUD operations.
 */
export const useContacts = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState<FilterConfig>({ city: null, statuses: [], vacancies: [], registrationDate: null, showPendingOnly: false });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'id', direction: 'descending' });
    const [currentPage, setCurrentPage] = useState(1);
    const [totalContacts, setTotalContacts] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    const itemsPerPage = 20;

    const query = useMemo(() => {
        return async () => {
            let collection = db.contacts.toCollection();

            // Apply Dexie's client-side filtering first.
            // This is more efficient than loading the whole table into memory.
            if (filters.city) {
                collection = collection.filter(c => c.city === filters.city);
            }
            if (filters.statuses.length > 0) {
                 collection = collection.filter(c => {
                    return filters.statuses.some(filterStatus => {
                        const lowerFilter = filterStatus.toLowerCase();

                        if (lowerFilter === 'активный') {
                            return isActive(c);
                        }
                        
                        // For other statuses, use exact match
                        return String(c.status).toLowerCase() === lowerFilter;
                    });
                });
            }
            if (filters.vacancies.length > 0) {
                collection = collection.filter(c => filters.vacancies.includes(c.vacancy));
            }
            if (filters.registrationDate) {
                collection = collection.filter(c => c.registrationDate === filters.registrationDate);
            }
            
            // Logic for "Pending Actions" filter
            if (filters.showPendingOnly) {
                const now = new Date().getTime();
                collection = collection.filter(c => {
                    const lowerStatus = String(c.status).toLowerCase();
                    // Exclude if inactive due to reasons or already active status
                    if (c.changedMind || c.otherReason) return false;
                    if (lowerStatus === 'активный') return false;

                    const statuses = c.messageStatus || ['pending', 'pending', 'pending', 'pending'];
                    const dates = c.messageSentDates || [null, null, null, null];

                    // 1. Welcome Message: Status 'created', msg1 pending
                    if (statuses[0] === 'pending' && lowerStatus === 'создан') return true;

                    // 2. Reminder 1: Msg 1 sent, > 24h ago, Msg 2 pending
                    if (statuses[1] === 'pending' && statuses[0] === 'sent' && dates[0]) {
                        if (now - new Date(dates[0]).getTime() >= 24 * 3600 * 1000) return true;
                    }

                    // 3. Reminder 2: Msg 2 sent, > 24h ago, Msg 3 pending
                    if (statuses[2] === 'pending' && statuses[1] === 'sent' && dates[1]) {
                        if (now - new Date(dates[1]).getTime() >= 24 * 3600 * 1000) return true;
                    }

                    // 4. Final: Msg 3 sent, > 48h ago, Msg 4 pending
                    if (statuses[3] === 'pending' && statuses[2] === 'sent' && dates[2]) {
                        if (now - new Date(dates[2]).getTime() >= 48 * 3600 * 1000) return true;
                    }

                    return false;
                });
            }

            if (searchTerm) {
                const lowercasedTerm = searchTerm.toLowerCase();
                collection = collection.filter(c =>
                    c.firstName.toLowerCase().includes(lowercasedTerm) ||
                    c.lastName.toLowerCase().includes(lowercasedTerm) ||
                    c.phoneNumber.replace(/[^\d]/g, '').includes(lowercasedTerm.replace(/[^\d]/g, ''))
                );
            }

            // Get the filtered results as an array.
            // Sorting and pagination will be done in memory.
            const filteredArray = await collection.toArray();
            
            setTotalContacts(filteredArray.length);

            // Perform sorting in-memory on the array because Dexie cannot orderBy after filter.
            const sortedArray = [...filteredArray]; // work with a copy

            // Priority sort: «Вернулся» always floats to the top
            const statusPriority = (contact: typeof sortedArray[0]) =>
                String(contact.status).toLowerCase() === 'вернулся' ? 0 : 1;

            if (sortConfig) {
                sortedArray.sort((a, b) => {
                    // First: priority (Вернулся on top)
                    const priorityDiff = statusPriority(a) - statusPriority(b);
                    if (priorityDiff !== 0) return priorityDiff;

                    const aVal = a[sortConfig.key];
                    const bVal = b[sortConfig.key];
        
                    if (aVal == null && bVal == null) return 0;
                    if (aVal == null) return 1;
                    if (bVal == null) return -1;
                    
                    let comparison = 0;
                    if (typeof aVal === 'string' && typeof bVal === 'string') {
                        // This handles dates (YYYY-MM-DD strings) and text correctly.
                        comparison = aVal.localeCompare(bVal, 'ru', { numeric: true, sensitivity: 'base' });
                    } else {
                       if (aVal > bVal) comparison = 1;
                       else if (aVal < bVal) comparison = -1;
                    }

                    // Apply sort direction
                    const directionalComparison = sortConfig.direction === 'descending' ? comparison * -1 : comparison;

                    // If the primary sort values are not equal, return the result
                    if (directionalComparison !== 0) {
                        return directionalComparison;
                    }

                    // Tie-breaker: If primary sort values are equal, sort by ID descending to show newest first.
                    // This ensures a consistent "newest first" order across all sorts.
                    const aId = a.id || 0;
                    const bId = b.id || 0;
                    // Sort by ID descending as a fallback.
                    if (aId > bId) return -1;
                    if (aId < bId) return 1;
                    
                    return 0;
                });
            }
            
            // Perform pagination in-memory.
            return sortedArray.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
        };
    }, [searchTerm, filters, sortConfig, currentPage, itemsPerPage]);

    const contacts = useLiveQuery(query, [searchTerm, filters, sortConfig, currentPage], []);

    const filterOptions = useLiveQuery(async () => {
        const allContacts = await db.contacts.toArray();
        const cities = [...new Set(allContacts.map(c => c.city).filter(city => city && city !== '-'))].sort();
        const vacancies = [...new Set(allContacts.map(c => c.vacancy).filter(Boolean))].sort();
        const statuses = ['Создан', 'Приглашен в ХАБ', 'Активный', 'Вернулся'];
        return { cities, statuses, vacancies };
    }, [], { cities: [], statuses: [], vacancies: [] });
    
    useEffect(() => {
        const checkDb = async () => {
            setIsLoading(true);
            try {
                await db.contacts.count();
            } catch (e) {
                console.error("Database initialization check failed:", e);
            }
            setIsLoading(false);
        };
        checkDb();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filters]);

    const addContact = useCallback(async (contact: Contact): Promise<number> => {
        // Check for duplicate phoneNumber
        const existing = await db.contacts.where('phoneNumber').equals(contact.phoneNumber).first();
        if (existing) {
            throw new Error('Контакт с таким номером телефона уже существует.');
        }

        const isNowActive = isActive(contact);
        const now = new Date().toISOString();
        const formattedContact: Omit<Contact, 'id'> = {
          ...contact,
          firstName: contact.firstName?.trim() || '-',
          lastName: contact.lastName?.trim() || '-',
          status: contact.status.charAt(0).toUpperCase() + contact.status.slice(1).toLowerCase(),
          lastUpdated: now,
          messageStatus: isNowActive ? (['sent', 'sent', 'sent', 'sent'] as const) : (['pending', 'pending', 'pending', 'pending'] as const),
          messageSentDates: isNowActive ? Array(4).fill(now) : [null, null, null, null],
          messageSentManually: [false, false, false, false],
          changedMind: contact.changedMind || false,
          otherReason: contact.otherReason || false,
        };
        const newId = await db.contacts.add(formattedContact as Contact);
        
        // Queue for remote sync
        enqueueAction('CREATE', 'contacts', { ...formattedContact, id: newId })
            .then(() => processQueue())
            .catch(err => console.error('Sync queue error:', err));

        return newId as number;
    }, []);

    const updateContact = useCallback(async (contactToSave: Contact) => {
        if (contactToSave.id) {
            const existingContact = await db.contacts.get(contactToSave.id);
            if (!existingContact) return;
            
            // Check for duplicate phoneNumber if it was changed
            if (contactToSave.phoneNumber !== existingContact.phoneNumber) {
                const duplicate = await db.contacts.where('phoneNumber').equals(contactToSave.phoneNumber).first();
                if (duplicate && duplicate.id !== contactToSave.id) {
                    throw new Error('Контакт с таким номером телефона уже существует.');
                }
            }
    
            const wasActive = isActive(existingContact);
            const isNowActive = isActive(contactToSave);
    
            // This robustly merges the changes. Any property on contactToSave (like an updated
            // messageStatus or a changed firstName from a form) will overwrite the existing value.
            // Properties not present on contactToSave (if it's a partial update) will be retained
            // from existingContact.
            const updateData: Contact = {
                ...existingContact,
                ...contactToSave,
                firstName: contactToSave.firstName?.trim() || '-',
                lastName: contactToSave.lastName?.trim() || '-',
                status: contactToSave.status.charAt(0).toUpperCase() + contactToSave.status.slice(1).toLowerCase(),
                lastUpdated: new Date().toISOString(),
            };
    
            if (isNowActive && !wasActive) {
                const now = new Date().toISOString();
                if (!updateData.activationDate) {
                    updateData.activationDate = now.split('T')[0];
                }
                // When a contact becomes active, mark all messages as sent.
                updateData.messageStatus = ['sent', 'sent', 'sent', 'sent'];
                // Fill all sent dates with the activation time to reflect this.
                updateData.messageSentDates = [now, now, now, now];
            }
    
            await db.contacts.update(contactToSave.id, updateData);

            // Queue for remote sync
            enqueueAction('UPDATE', 'contacts', { ...updateData, id: contactToSave.id })
                .then(() => processQueue())
                .catch(err => console.error('Sync queue error:', err));
        }
    }, []);

    const deleteContact = useCallback(async (id: number) => {
        const contact = await db.contacts.get(id);
        if (contact) {
            const phoneNumber = contact.phoneNumber;
            await db.contacts.delete(id);

            // Queue for remote sync
            enqueueAction('DELETE', 'contacts', phoneNumber)
                .then(() => processQueue())
                .catch(err => console.error('Sync queue error:', err));
        }
    }, []);

    const importContacts = useCallback(async (newContacts: Contact[]) => {
        let addedCount = 0;
        let skippedCount = 0;
        await db.transaction('rw', db.contacts, async () => {
            for (const contact of newContacts) {
                const existing = await db.contacts.get({ phoneNumber: contact.phoneNumber });
                if (!existing) {
                    const isNowActive = isActive(contact);
                    const now = new Date().toISOString();
                    await db.contacts.add({ 
                        ...contact, 
                        lastUpdated: now,
                        messageStatus: isNowActive 
                            ? ['sent', 'sent', 'sent', 'sent'] 
                            : ['pending', 'pending', 'pending', 'pending'],
                        messageSentDates: isNowActive ? Array(4).fill(now) : [null, null, null, null],
                        messageSentManually: [false, false, false, false],
                        changedMind: false,
                        otherReason: false,
                    });
                    addedCount++;
                } else {
                    skippedCount++;
                }
            }
        });
        return { addedCount, skippedCount };
    }, []);
    
    const getContactCount = useCallback(async () => {
        return await db.contacts.count();
    }, []);

    const syncWithGoogleSheet = useCallback(async () => {
        const baseUrl = import.meta.env.VITE_CONTACTS_SHEET_URL?.trim() || '';
        if (!baseUrl) {
            throw new Error('VITE_CONTACTS_SHEET_URL is not configured. Check .env.local');
        }
        const separator = baseUrl.includes('?') ? '&' : '?';
        const sheetUrl = `${baseUrl}${separator}_=${new Date().getTime()}`;

        try {
            // Use the multi-proxy fetch function
            const csvData = await fetchGoogleSheetCsv(sheetUrl);
            
            const { parseContactsFromCsv } = await import('../utils/parser');
            const sheetContacts = parseContactsFromCsv(csvData);

            let addedCount = 0;
            let updatedCount = 0;
            let deletedCount = 0;
        
            await db.transaction('rw', db.contacts, async () => {
              // Step 1: Handle Deletions. Find local contacts that are no longer in the sheet.
              const sheetPhoneNumbers = new Set(sheetContacts.map(c => c.phoneNumber));
              const localContacts = await db.contacts.toArray();
              
              const contactsToDelete = localContacts.filter(c => !sheetPhoneNumbers.has(c.phoneNumber));
              
              if (contactsToDelete.length > 0) {
                const idsToDelete = contactsToDelete.map(c => c.id!);
                await db.contacts.bulkDelete(idsToDelete);
                deletedCount = contactsToDelete.length;
              }

              // Step 2: Handle Additions and Updates. Iterate through sheet contacts.
              for (const newContact of sheetContacts) {
                const existing = await db.contacts.get({ phoneNumber: newContact.phoneNumber });
                
                if (existing && existing.id) {
                    const fieldsToCompare: (keyof Contact)[] = [
                        'firstName', 'lastName', 'city', 'vacancy', 'status', 'registrationDate', 'message'
                    ];

                    const hasChanged = fieldsToCompare.some(key => {
                        const val1 = existing[key] ?? '';
                        const val2 = newContact[key] ?? '';
                        return String(val1).trim() !== String(val2).trim();
                    });
                    
                    const messageStatusChanged = JSON.stringify(existing.messageStatus || []) !== JSON.stringify(newContact.messageStatus || []);
                    const messageDatesChanged = JSON.stringify(existing.messageSentDates || []) !== JSON.stringify(newContact.messageSentDates || []);
                    // CRITICAL FIX: Ensure message channels are also checked for changes
                    const messageChannelsChanged = JSON.stringify(existing.messageChannels || []) !== JSON.stringify(newContact.messageChannels || []);

                    // NEW: Re-engagement fields check
                    const reengChanged = 
                        existing.reengagementMessageSent !== newContact.reengagementMessageSent ||
                        existing.reengagementChannel !== newContact.reengagementChannel ||
                        existing.reengagementDate !== newContact.reengagementDate;

                    // Compare state flags (Messenger status)
                    const newChangedMindValue = newContact.messenger_status?.toLowerCase().trim().includes('передумал');
                    const changedMindStatusChanged = existing.changedMind !== newChangedMindValue;

                    const newOtherReasonValue = newContact.messenger_status?.toLowerCase().trim().includes('другие причины');
                    const otherReasonStatusChanged = existing.otherReason !== newOtherReasonValue;
                    
                    const wasActive = isActive(existing);
                    const isNowActive = isActive(newContact);
                    const activationStatusChanged = isNowActive && !wasActive;


                    if (hasChanged || messageStatusChanged || messageDatesChanged || messageChannelsChanged || reengChanged || changedMindStatusChanged || otherReasonStatusChanged || activationStatusChanged) {
                        const now = new Date().toISOString();
                        
                        const updateData: Partial<Contact> = {
                          firstName: newContact.firstName,
                          lastName: newContact.lastName,
                          registrationDate: newContact.registrationDate,
                          city: newContact.city,
                          vacancy: newContact.vacancy,
                          status: newContact.status,
                          message: newContact.message,
                          changedMind: newChangedMindValue,
                          otherReason: newOtherReasonValue,
                          lastUpdated: now,
                        };
        
                        if (isNowActive && !wasActive) {
                            if (!existing.activationDate) {
                                updateData.activationDate = now.split('T')[0];
                            }
                            // If status changes to active, override sheet data and mark all as sent.
                            updateData.messageStatus = ['sent', 'sent', 'sent', 'sent'];
                            updateData.messageSentDates = [now, now, now, now];
                        } else {
                            // Otherwise, take message status from the synced sheet.
                            updateData.messageStatus = newContact.messageStatus;
                            updateData.messageSentDates = newContact.messageSentDates;
                            // CRITICAL FIX: Update channel data (WA/TG) from the sheet
                            updateData.messageChannels = newContact.messageChannels;
                            // Update re-engagement data
                            updateData.reengagementMessageSent = newContact.reengagementMessageSent;
                            updateData.reengagementChannel = newContact.reengagementChannel;
                            updateData.reengagementDate = newContact.reengagementDate;
                        }
        
                        await db.contacts.update(existing.id, updateData);
                        updatedCount++;
                    }
                } else if (!existing) {
                  const now = new Date().toISOString();
                  const isNowActive = isActive(newContact);

                  // Determine message status based on activation.
                  const messageStatus: ('pending' | 'sent')[] = isNowActive ? ['sent', 'sent', 'sent', 'sent'] : (newContact.messageStatus || ['pending', 'pending', 'pending', 'pending']);
                  const messageSentDates = isNowActive ? [now, now, now, now] : newContact.messageSentDates;
                  
                  // Flags from parser
                  const msStatus = newContact.messenger_status?.toLowerCase().trim() || '';

                  await db.contacts.add({ 
                      ...newContact, 
                      lastUpdated: now,
                      activationDate: isNowActive ? now.split('T')[0] : undefined,
                      messageStatus,
                      messageSentDates,
                      messageChannels: newContact.messageChannels, // Ensure channels are added for new contacts
                      reengagementMessageSent: newContact.reengagementMessageSent,
                      reengagementChannel: newContact.reengagementChannel,
                      reengagementDate: newContact.reengagementDate,
                      messageSentManually: [false, false, false, false],
                      changedMind: msStatus.includes('передумал'),
                      otherReason: msStatus.includes('другие причины'),
                  });
                  addedCount++;
                }
              }
            });
        
            return { addedCount, updatedCount, deletedCount };
        } catch (error) {
            console.error("Error during Google Sheet sync:", error);
            throw error;
        }
    }, []);

    return {
        contacts: contacts || [],
        totalContacts,
        isLoading: isLoading || contacts === undefined,
        filterOptions,
        searchTerm,
        setSearchTerm,
        filters,
        setFilters,
        sortConfig,
        setSortConfig,
        currentPage,
        setCurrentPage,
        itemsPerPage,
        addContact,
        updateContact,
        deleteContact,
        importContacts,
        getContactCount,
        syncWithGoogleSheet,
    };
};

export const useUsefulNotes = () => {
  const notes = useLiveQuery(
    () => db.usefulNotes.orderBy('updatedAt').reverse().toArray(),
    []
  );

  const addNote = useCallback(async (note: { title: string; content: string }) => {
    const now = new Date().toISOString();
    const newNote: UsefulNote = {
      title: note.title,
      content: note.content,
      createdAt: now,
      updatedAt: now,
    };
    await db.usefulNotes.add(newNote);
  }, []);

  const updateNote = useCallback(async (id: number, data: { title: string; content: string }) => {
    const now = new Date().toISOString();
    await db.usefulNotes.update(id, { title: data.title, content: data.content, updatedAt: now });
  }, []);

  const deleteNote = useCallback(async (id: number) => {
    await db.usefulNotes.delete(id);
  }, []);

  return {
    notes: notes || [],
    addNote,
    updateNote,
    deleteNote,
  };
};

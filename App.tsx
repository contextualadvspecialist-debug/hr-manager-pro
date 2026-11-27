
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Contact, ToastMessage, SyncStatus, UsefulNote } from './types';
import { useContacts, useUsefulNotes } from './hooks/useContacts';
import { useTimeline } from './hooks/useTimeline';
import { useIncome } from './hooks/useIncome';
import { useTheme } from './hooks/useTheme';
import { useSync } from './hooks/useSync';
import { useDataExport } from './hooks/useDataExport';
import { readFileAsJson, parseContactsFromFile } from './utils/parser';
import { db } from './services/db';
import { uploadContactToGoogleSheet, deleteContactFromGoogleSheet } from './services/googleSheetSync';
import { AnimatePresence } from 'framer-motion';

import { WelcomeScreen } from './WelcomeScreen';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DataTable } from './components/DataTable';
import { Pagination } from './components/Pagination';
import { Footer } from './components/Footer';
import { Modal } from './components/Modal';
import { ContactForm } from './components/ContactForm';
import { ToastContainer } from './components/Toast';
import { StatisticsPage } from './components/StatisticsPage';
import { MessageGeneratorModal } from './components/MessageGeneratorModal';
import { ReengagementModal } from './components/ReengagementModal';
import { NeumorphicButton } from './components/NeumorphicButton';
import { PlusIcon, TrashIcon, DownloadIcon, UploadIcon, RefreshCwIcon, XIcon } from './components/icons';
import { TasksPage } from './components/TasksPage';
import TaskModal from './components/TaskModal';
import { useTasks } from './hooks/useTasks';
import type { Task } from './types';
import { IncomePage } from './components/IncomePage';
import { TariffsPage } from './components/TariffsPage';
import { ReportsPage } from './components/ReportsPage';
import { KanbanBoard } from './components/KanbanBoard';
import { MapPage } from './components/MapPage';
import { TemplatesPage } from './components/TemplatesPage';
import { ScriptsPage } from './components/ScriptsPage';
import { CalculatorPage } from './components/CalculatorPage';
import { ColorPickerModal } from './components/ColorPickerModal';
import { GoogleScriptSetupModal } from './components/GoogleScriptSetupModal';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import { TimelineModal } from './components/TimelineModal';
import { CalendarPage } from './components/CalendarPage';
import { AmbientBackground } from './components/AmbientBackground';
import { UsefulNoteModal } from './components/UsefulNoteModal';
import { UsefulPage } from './components/UsefulNotePage';
import { PageTransition } from './components/PageTransition';
import { CommandPalette } from './components/CommandPalette';
import { ContactDetailsModal } from './components/ContactDetailsModal';

// NoteCard, UsefulNoteModal, and UsefulPage extracted to:
// - components/UsefulNoteModal.tsx
// - components/UsefulNotePage.tsx

type View = 'dashboard' | 'statistics' | 'useful' | 'tasks' | 'income' | 'tariffs' | 'reports' | 'kanban' | 'map' | 'calendar' | 'templates' | 'scripts' | 'calculator';

export const App: React.FC = () => {
  const {
    contacts,
    totalContacts,
    isLoading,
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
  } = useContacts();

  const { syncIncomeData } = useIncome();
  const { addEvent } = useTimeline();
  const { notes, addNote, updateNote } = useUsefulNotes();
  const { tasksByContact } = useTasks();

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskEditingContactId, setTaskEditingContactId] = useState<number | undefined>();
  const [editingTask, setEditingTask] = useState<Task | undefined>();

  // --- State managed by extracted hooks ---
  const { theme, accentColor, setAccentColor, lightBaseColor, setLightBaseColor, darkBaseColor, setDarkBaseColor, toggleTheme, handleResetColors } = useTheme();

  const [isAppReady, setIsAppReady] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [view, setView] = useState<View>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const importFileRef = useRef<HTMLInputElement>(null);
  const restoreFileRef = useRef<HTMLInputElement>(null);

  // --- Modal state (kept inline for now — individual useState is clearer for handlers) ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [isUsefulNoteModalOpen, setIsUsefulNoteModalOpen] = useState(false);
  const [selectedUsefulNote, setSelectedUsefulNote] = useState<UsefulNote | null>(null);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [messageContact, setMessageContact] = useState<Contact | null>(null);
  const [messageIndex, setMessageIndex] = useState<number | null>(null);
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [timelineContact, setTimelineContact] = useState<Contact | null>(null);
  const [isReengagementModalOpen, setIsReengagementModalOpen] = useState(false);
  const [reengagementContact, setReengagementContact] = useState<Contact | null>(null);
  const [isActivatedModalOpen, setIsActivatedModalOpen] = useState(false);
  const [activatedContact, setActivatedContact] = useState<Contact | null>(null);
  const [activatedMessageIndex, setActivatedMessageIndex] = useState(0);
  const [isViewContactModalOpen, setIsViewContactModalOpen] = useState(false);
  const [viewingContact, setViewingContact] = useState<Contact | null>(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);

  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'info', options: Partial<Omit<ToastMessage, 'message' | 'type'>> = {}) => {
    setToasts(prev => {
      const newToast: ToastMessage = {
        id: Date.now(),
        message,
        type,
        ...options
      };
      
      if (options.id) {
        const existing = prev.find(t => t.id === options.id);
        if (existing) return prev;
      }
      
      return [...prev, newToast];
    });
  }, []);

  const removeToast = useCallback((id: number | string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  // --- Hooks that depend on addToast ---
  const { syncStatus, lastSyncTime, handleSync, pendingCount: syncQueueCount } = useSync(syncWithGoogleSheet, isAppReady, addToast);
  const { handleBackup, handleExportToExcel, handleExportToPDF, handleRestore } = useDataExport(addToast);

  const allContacts = useLiveQuery(() => db.contacts.toArray(), []);
  
  const pendingActionsCount = useMemo(() => {
    if (!allContacts) return 0;
    const now = new Date().getTime();
    return allContacts.reduce((count, contact) => {
        const lowerStatus = String(contact.status).toLowerCase();
        if (contact.changedMind || contact.otherReason) return count;
        if (lowerStatus === 'активный') return count;

        const statuses = contact.messageStatus || ['pending', 'pending', 'pending', 'pending'];
        const dates = contact.messageSentDates || [null, null, null, null];
        
        if (statuses[0] === 'pending' && lowerStatus === 'создан') return count + 1;
        if (statuses[1] === 'pending' && statuses[0] === 'sent' && dates[0]) {
            if (now - new Date(dates[0]).getTime() >= 24 * 3600 * 1000) return count + 1;
        }
        if (statuses[2] === 'pending' && statuses[1] === 'sent' && dates[1]) {
            if (now - new Date(dates[1]).getTime() >= 24 * 3600 * 1000) return count + 1;
        }
        if (statuses[3] === 'pending' && statuses[2] === 'sent' && dates[2]) {
            if (now - new Date(dates[2]).getTime() >= 48 * 3600 * 1000) return count + 1;
        }
        return count;
    }, 0);
  }, [allContacts]);
  
  // Command Palette Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleShowPendingContacts = useCallback(() => {
      setView('dashboard');
      setSearchTerm('');
      setFilters({ 
          city: null, 
          statuses: [], 
          vacancies: [], 
          registrationDate: null, 
          showPendingOnly: true 
      });
      addToast('Показаны контакты, ожидающие отправки сообщения.', 'info');
  }, [setFilters, setSearchTerm, addToast]);

  const handleClearPendingFilter = useCallback(() => {
      setFilters(prev => ({ ...prev, showPendingOnly: false }));
  }, [setFilters]);

  const handleRestoreClick = () => {
    if (restoreFileRef.current) {
      restoreFileRef.current.click();
    }
  };

  const handleImportFromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const jsonData = await readFileAsJson(file);
      const parsedContacts = parseContactsFromFile(jsonData);
      const { addedCount, skippedCount } = await importContacts(parsedContacts);
      addToast(`Импорт завершен. Добавлено: ${addedCount}, Пропущено: ${skippedCount}`, 'success');
    } catch (error) {
      console.error('Import error:', error);
      addToast('Ошибка импорта файла', 'error');
    }
    if (importFileRef.current) importFileRef.current.value = '';
  };

  const handleAdd = () => {
    setEditingContact(null);
    setIsModalOpen(true);
  };

  const handleEdit = (contact: Contact) => {
    setEditingContact(contact);
    setIsModalOpen(true);
  };

  const handleViewContact = (contact: Contact) => {
      setViewingContact(contact);
      setIsViewContactModalOpen(true);
  };

  const handleDeleteRequest = (contact: Contact) => {
    setContactToDelete(contact);
    setIsDeleteModalOpen(true);
  };

  const handleShowTasks = (contact: Contact) => {
    setTaskEditingContactId(contact.id);
    setEditingTask(undefined);
    setIsTaskModalOpen(true);
  };

  const handleGenerateMessage = (contact: Contact, index: number) => {
    setMessageContact(contact);
    setMessageIndex(index);
    setIsMessageModalOpen(true);
  };

  const handleShowTimeline = (contact: Contact) => {
      setTimelineContact(contact);
      setIsTimelineOpen(true);
  };

  const handleIntroSent = async (contact: Contact) => {
      if (!contact.id) return;
      const now = new Date().toISOString();
      const updatedContact = { ...contact, introMessageSent: true };

      // Also mark the first message (Welcome) as sent via WhatsApp if it's currently pending.
      // This ensures the visual pipeline updates immediately when using the Quick Intro action.
      if (!updatedContact.messageStatus) updatedContact.messageStatus = ['pending', 'pending', 'pending', 'pending'];
      if (!updatedContact.messageSentDates) updatedContact.messageSentDates = [null, null, null, null];
      if (!updatedContact.messageChannels) updatedContact.messageChannels = [null, null, null, null];
      
      if (updatedContact.messageStatus[0] === 'pending') {
          const newStatus = [...updatedContact.messageStatus];
          newStatus[0] = 'sent';
          updatedContact.messageStatus = newStatus as any;

          const newDates = [...updatedContact.messageSentDates];
          newDates[0] = now;
          updatedContact.messageSentDates = newDates;

          const newChannels = [...updatedContact.messageChannels];
          newChannels[0] = 'wa'; // Quick intro uses WhatsApp
          updatedContact.messageChannels = newChannels as any;
          
          await addEvent(contact.id, 'message_sent', 'Отправлено приветствие (Быстрое действие)');
      }

      await updateContact(updatedContact);
      addToast('Отправлено приветствие', 'success');
  };

  const handleShowReengagement = (contact: Contact) => {
      setReengagementContact(contact);
      setIsReengagementModalOpen(true);
  };

  const handleShowActivated = (contact: Contact) => {
      setActivatedContact(contact);
      setActivatedMessageIndex(0);
      setIsActivatedModalOpen(true);
  };

  const handleActivatedSent = async (copied: boolean) => {
      setIsActivatedModalOpen(false);
      if (copied && activatedContact && activatedContact.id) {
          try {
              const updatedContact = { ...activatedContact, activatedMessageSent: true };
              await updateContact(updatedContact);
              await addEvent(activatedContact.id, 'message_sent', 'Отправлено сообщение активированному курьеру без заказов');
              addToast('Отправлено! Курьер помечен.', 'success');
          } catch (e) {
              console.error(e);
              addToast('Не удалось сохранить статус отправки', 'error');
          }
      }
  };

  const handleRestartFunnel = async (contact: Contact) => {
      if (!contact.id) return;
      const confirmed = window.confirm(
          `Перезапустить воронку для ${contact.firstName} ${contact.lastName}?\n\n• Статус → «Вернулся»\n• Все кружки сообщений сбросятся\n• История сохраняется`
      );
      if (!confirmed) return;

      try {
          const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
          const updatedContact: Contact = {
              ...contact,
              status: 'Вернулся',
              registrationDate: today,
              messageStatus: ['sent', 'pending', 'pending', 'pending'],
              messageSentDates: [today, null, null, null],
              messageSentManually: [true, false, false, false],
              messageChannels: [null, null, null, null],
          };
          await updateContact(updatedContact);
          await addEvent(contact.id, 'status_change', 'Воронка перезапущена вручную — статус «Вернулся»');
          addToast('Воронка перезапущена. Статус: «Вернулся»', 'success');
      } catch (e) {
          console.error(e);
          addToast('Ошибка перезапуска воронки', 'error');
      }
  };

  const handleSaveContact = async (contact: Contact) => {
    try {
      let id = contact.id;
      if (id) {
        await updateContact(contact);
        addToast('Контакт обновлен', 'success');
      } else {
        id = await addContact(contact);
        addToast('Контакт создан', 'success');
      }
      setIsModalOpen(false);
    } catch (error) {
        console.error(error);
        addToast(error instanceof Error ? error.message : 'Ошибка при сохранении', 'error');
    }
  };



  const handleMessageModalClose = async (copied: boolean, channels?: { wa: boolean, tg: boolean, sms: boolean, max: boolean }) => {
    if (copied && messageContact && messageIndex !== null && messageContact.id) {
      const updatedContact = { ...messageContact };
      
      if (!updatedContact.messageStatus) updatedContact.messageStatus = ['pending', 'pending', 'pending', 'pending'];
      if (!updatedContact.messageSentDates) updatedContact.messageSentDates = [null, null, null, null];
      if (!updatedContact.messageSentManually) updatedContact.messageSentManually = [false, false, false, false];
      if (!updatedContact.messageChannels) updatedContact.messageChannels = [null, null, null, null];

      const newStatus = [...updatedContact.messageStatus];
      newStatus[messageIndex] = 'sent';
      updatedContact.messageStatus = newStatus as ['pending' | 'sent', 'pending' | 'sent', 'pending' | 'sent', 'pending' | 'sent'];
      
      const newDates = [...updatedContact.messageSentDates];
      newDates[messageIndex] = new Date().toISOString();
      updatedContact.messageSentDates = newDates;

      const newManual = [...updatedContact.messageSentManually];
      newManual[messageIndex] = true;
      updatedContact.messageSentManually = newManual;
      
      let channelVal: 'wa' | 'tg' | 'both' | 'sms' | 'max' | null = null;
      if (channels) {
          if (channels.wa && channels.tg) channelVal = 'both';
          else if (channels.wa) channelVal = 'wa';
          else if (channels.tg) channelVal = 'tg';
          else if (channels.sms) channelVal = 'sms';
          else if (channels.max) channelVal = 'max';
      }
      const newChannels = [...updatedContact.messageChannels];
      newChannels[messageIndex] = channelVal;
      updatedContact.messageChannels = newChannels;

      try {
          await updateContact(updatedContact);
          
          const msgTitles = ['Приветствие', 'Напоминание 1', 'Напоминание 2', 'Финальное'];
          await addEvent(messageContact.id, 'message_sent', `Отправлено сообщение: ${msgTitles[messageIndex]}`);
          
          addToast('Статус сообщения обновлен', 'success');
      } catch (e) {
          console.error(e);
          addToast('Ошибка обновления статуса', 'error');
      }
    }
    setIsMessageModalOpen(false);
    setMessageContact(null);
    setMessageIndex(null);
  };



  const handleConfirmDelete = async () => {
    if (contactToDelete && contactToDelete.id) {
      try {
        await deleteContact(contactToDelete.id);
        addToast('Контакт удален', 'success');
      } catch (e) {
        addToast('Ошибка при удалении', 'error');
      }
    }
    setIsDeleteModalOpen(false);
    setContactToDelete(null);
  };



  const handleReengagementSent = async (contact: Contact, channels?: { wa: boolean, tg: boolean, sms: boolean, max: boolean }) => {
      if (!contact.id) return;
      
      let channelVal: 'wa' | 'tg' | 'both' | 'sms' | 'max' | null = null;
      if (channels) {
          if (channels.wa && channels.tg) channelVal = 'both';
          else if (channels.wa) channelVal = 'wa';
          else if (channels.tg) channelVal = 'tg';
          else if (channels.sms) channelVal = 'sms';
          else if (channels.max) channelVal = 'max';
      }

      const now = new Date().toISOString();

      const updatedContact = { 
          ...contact, 
          reengagementMessageSent: true, 
          reengagementChannel: channelVal,
          reengagementDate: now
      };
      
      try {
          await updateContact(updatedContact);
          await addEvent(contact.id, 'message_sent', 'Отправлено сообщение для возврата (Re-engagement)');
          
          addToast('Статус отправки обновлен', 'success');
      } catch (error) {
          console.error('Failed to update re-engagement status:', error);
          addToast('Не удалось сохранить статус отправки', 'error');
      }
  };

  const handleEditUsefulNote = (note: UsefulNote) => {
      setSelectedUsefulNote(note);
      setIsUsefulNoteModalOpen(true);
  };

  const handleSaveUsefulNote = async (noteToSave: UsefulNote | Omit<UsefulNote, 'id' | 'createdAt' | 'updatedAt'>) => {
    const isNew = !('id' in noteToSave);
    const data = { title: noteToSave.title || 'Без названия', content: noteToSave.content || '' };
    
    if (isNew) {
      await addNote(data);
    } else {
      await updateNote((noteToSave as UsefulNote).id, data);
    }
    
    setIsUsefulNoteModalOpen(false);
    setSelectedUsefulNote(null);
    addToast('Заметка сохранена', 'success');
  };

  const handleSelectContactFromPalette = (contact: Contact) => {
      handleEdit(contact);
  };


  const handleSelectNoteFromPalette = (note: UsefulNote) => {
      handleEditUsefulNote(note);
  };

  const handleSelectCityFromPalette = (city: string) => {
      setView('dashboard');
      setFilters(prev => ({ ...prev, city, showPendingOnly: false }));
      addToast(`Фильтр по городу: ${city}`, 'info');
  };

  const handleNavigateFromPalette = (view: View) => {
      setView(view);
  };



  useEffect(() => {
      const check = async () => {
          const count = await getContactCount();
          if (count > 0) setIsAppReady(true);
      };
      check();
  }, [getContactCount]);


  if (!isAppReady) {
      return <WelcomeScreen onSync={async () => { await handleSync(); setIsAppReady(true); }} onError={(msg) => addToast(msg, 'error')} />;
  }

  return (
    <div className="min-h-screen flex flex-col font-sans relative overflow-hidden">
      <AmbientBackground />
      <div className="relative z-10 flex flex-col h-screen">
          <Header
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            view={view}
            setView={setView}
            theme={theme}
            toggleTheme={toggleTheme}
            onOpenColorPicker={() => setIsColorPickerOpen(true)}
            pendingActionsCount={pendingActionsCount}
            onShowPending={handleShowPendingContacts}
            onAdd={handleAdd}
            onImport={() => importFileRef.current?.click()}
            onExport={handleExportToExcel}
            onExportPdf={handleExportToPDF}
            onBackup={handleBackup}
            onRestore={handleRestoreClick}
          />
          <div className="flex-grow min-h-0 p-4 md:p-6 overflow-hidden">
            <div className="max-w-screen-2xl mx-auto h-full flex items-center gap-6">
                {view === 'dashboard' && (
                    <div className="w-72 flex-shrink-0 h-[calc(100vh-12.5rem)]">
                        <Sidebar
                            isOpen={isSidebarOpen}
                            toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
                            filterOptions={filterOptions}
                            filters={filters}
                            setFilters={setFilters}
                            onAddContact={handleAdd}
                        />
                    </div>
                )}
                
                <div className="flex-grow min-w-0 h-full flex flex-col justify-center">
                    <AnimatePresence mode="wait">
                        {view === 'dashboard' && (
                            <PageTransition key="dashboard" className="h-[calc(100vh-12.5rem)] flex flex-col">
                                <div className="bg-base rounded-2xl shadow-neumorphic flex-grow flex flex-col overflow-hidden">
                                    <div className="flex justify-between items-center p-6 border-b border-border-color flex-shrink-0">
                                        <h2 className="text-2xl font-bold text-text-primary">
                                            {filters.showPendingOnly ? 'Ожидающие отправки' : 'Список'}
                                        </h2>
                                        <div className="flex items-center gap-4">
                                            {filters.showPendingOnly ? (
                                                <NeumorphicButton 
                                                    onClick={handleClearPendingFilter}
                                                    className="!p-2 flex items-center gap-2 text-sm"
                                                    title="Закрыть режим просмотра"
                                                >
                                                    <XIcon size={18} />
                                                    <span className="hidden sm:inline">Закрыть</span>
                                                </NeumorphicButton>
                                            ) : (
                                                <div className="relative">
                                                    <NeumorphicButton 
                                                        onClick={handleSync} 
                                                        disabled={syncStatus === 'syncing'}
                                                        className="!p-2 flex items-center gap-2 text-sm"
                                                        title="Синхронизировать с Google Таблицей"
                                                    >
                                                        <RefreshCwIcon size={18} className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
                                                        <span className="hidden sm:inline">Обновить</span>
                                                    </NeumorphicButton>
                                                    {syncQueueCount > 0 && (
                                                        <div 
                                                            className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white shadow-md animate-bounce z-10"
                                                            title={`${syncQueueCount} изменений ожидают синхронизации`}
                                                        >
                                                            {syncQueueCount > 99 ? '99+' : syncQueueCount}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <DataTable
                                        contacts={contacts}
                                        onEdit={handleEdit}
                                        onDeleteRequest={handleDeleteRequest}
                                        sortConfig={sortConfig}
                                        setSortConfig={setSortConfig}
                                        onShowTasks={handleShowTasks}
                                        onGenerateMessage={handleGenerateMessage}
                                        onShowTimeline={handleShowTimeline}
                                        tasksByContact={tasksByContact}
                                        onSendIntro={handleIntroSent}
                                        onShowReengagement={handleShowReengagement}
                                        onSendActivated={handleShowActivated}
                                        onRestartFunnel={handleRestartFunnel}
                                        onViewContact={handleViewContact}
                                        rowDensity="compact"
                                    />
                                    <Pagination
                                        currentPage={currentPage}
                                        totalItems={totalContacts}
                                        itemsPerPage={itemsPerPage}
                                        onPageChange={setCurrentPage}
                                    />
                                </div>
                            </PageTransition>
                        )}
                        {view === 'kanban' && allContacts && (
                            <PageTransition key="kanban" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <KanbanBoard 
                                    contacts={allContacts} 
                                    onUpdateContact={handleSaveContact}
                                    onEditContact={handleEdit}
                                />
                            </PageTransition>
                        )}
                        {view === 'map' && allContacts && (
                            <PageTransition key="map" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <MapPage contacts={allContacts} accentColor={accentColor} theme={theme} />
                            </PageTransition>
                        )}
                        {view === 'statistics' && allContacts && (
                            <PageTransition key="statistics" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <StatisticsPage contacts={allContacts} filterOptions={filterOptions} theme={theme} accentColor={accentColor} />
                            </PageTransition>
                        )}
                        {view === 'useful' && (
                            <PageTransition key="useful" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <UsefulPage addToast={addToast} onEditNote={handleEditUsefulNote} />
                            </PageTransition>
                        )}
                        {view === 'tasks' && (
                            <PageTransition key="tasks" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <TasksPage />
                            </PageTransition>
                        )}
                        {view === 'calendar' && (
                            <PageTransition key="calendar" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <CalendarPage />
                            </PageTransition>
                        )}
                        {view === 'income' && (
                            <PageTransition key="income" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <IncomePage addToast={addToast} theme={theme} accentColor={accentColor} />
                            </PageTransition>
                        )}
                        {view === 'tariffs' && (
                            <PageTransition key="tariffs" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <TariffsPage addToast={addToast} />
                            </PageTransition>
                        )}
                        {view === 'reports' && allContacts && (
                            <PageTransition key="reports" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <ReportsPage contacts={allContacts} filterOptions={filterOptions} theme={theme} accentColor={accentColor} addToast={addToast} />
                            </PageTransition>
                        )}
                        {view === 'templates' && (
                            <PageTransition key="templates" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <TemplatesPage />
                            </PageTransition>
                        )}
                        {view === 'scripts' && (
                            <PageTransition key="scripts" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <ScriptsPage />
                            </PageTransition>
                        )}
                        {view === 'calculator' && (
                            <PageTransition key="calculator" className="h-[calc(100vh-8.5rem)] flex flex-col">
                                <CalculatorPage />
                            </PageTransition>
                        )}
                    </AnimatePresence>
                </div>
            </div>
          </div>

          <Footer syncStatus={syncStatus} lastSyncTime={lastSyncTime} pendingCount={syncQueueCount} />

          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={editingContact ? 'Редактировать контакт' : 'Добавить контакт'}
          >
            <ContactForm
              onSave={handleSaveContact}
              onClose={() => setIsModalOpen(false)}
              existingContact={editingContact}
            />
          </Modal>
          
          <TaskModal 
            isOpen={isTaskModalOpen}
            onClose={() => {
                setIsTaskModalOpen(false);
                setEditingTask(undefined);
                setTaskEditingContactId(undefined);
            }}
            task={editingTask}
            initialContactId={taskEditingContactId}
          />
          
          <UsefulNoteModal
            isOpen={isUsefulNoteModalOpen}
            onClose={() => setIsUsefulNoteModalOpen(false)}
            onSave={handleSaveUsefulNote}
            note={selectedUsefulNote}
          />
          
          <TimelineModal
              isOpen={isTimelineOpen}
              onClose={() => setIsTimelineOpen(false)}
              contact={timelineContact}
          />
          
           <MessageGeneratorModal
            isOpen={isMessageModalOpen}
            onClose={handleMessageModalClose}
            contact={messageContact}
            addToast={addToast}
            messageIndex={messageIndex}
          />
          
          <ReengagementModal
            isOpen={isReengagementModalOpen}
            onClose={() => setIsReengagementModalOpen(false)}
            contact={reengagementContact}
            onSent={handleReengagementSent}
            addToast={addToast}
          />

          <MessageGeneratorModal
            isOpen={isActivatedModalOpen}
            onClose={handleActivatedSent}
            contact={activatedContact ? { ...activatedContact, status: 'активирован' } : null}
            addToast={addToast}
            messageIndex={activatedMessageIndex}
          />
          
          <ContactDetailsModal 
            isOpen={isViewContactModalOpen}
            onClose={() => setIsViewContactModalOpen(false)}
            contact={viewingContact}
          />
          
          <ColorPickerModal
            isOpen={isColorPickerOpen}
            onClose={() => setIsColorPickerOpen(false)}
            accentColor={accentColor}
            setAccentColor={setAccentColor}
            lightBaseColor={lightBaseColor}
            setLightBaseColor={setLightBaseColor}
            darkBaseColor={darkBaseColor}
            setDarkBaseColor={setDarkBaseColor}
            onReset={handleResetColors}
          />
          
          <GoogleScriptSetupModal
            isOpen={isSetupModalOpen}
            onClose={() => setIsSetupModalOpen(false)}
          />
          
          <DeleteConfirmationModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            onConfirm={handleConfirmDelete}
            contact={contactToDelete}
          />
          
          {allContacts && notes && (
              <CommandPalette 
                isOpen={isCommandPaletteOpen}
                onClose={() => setIsCommandPaletteOpen(false)}
                contacts={allContacts}
                notes={notes}
                onSelectContact={handleSelectContactFromPalette}
                onSelectNote={handleSelectNoteFromPalette}
                onSelectCity={handleSelectCityFromPalette}
                onNavigate={handleNavigateFromPalette}
              />
          )}

          <input type="file" ref={importFileRef} className="hidden" accept=".xlsx, .xls, .csv" onChange={handleImportFromFile} />
          <input type="file" ref={restoreFileRef} className="hidden" accept=".json" onChange={(e) => { handleRestore(e); if (restoreFileRef.current) restoreFileRef.current.value = ''; }} />
          
          <ToastContainer toasts={toasts} onDismiss={removeToast} />
      </div>
    </div>
  );
};

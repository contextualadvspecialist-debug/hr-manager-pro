
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchIcon, UserIcon, NotebookIcon, MapPinIcon, LayoutIcon, CommandIcon } from './icons';
import type { Contact, UsefulNote } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: Contact[];
  notes: UsefulNote[];
  onSelectContact: (contact: Contact) => void;
  onSelectNote: (note: UsefulNote) => void;
  onSelectCity: (city: string) => void;
  onNavigate: (view: any) => void;
}

type ResultItem =
  | { type: 'contact'; data: Contact; id: string }
  | { type: 'note'; data: UsefulNote; id: string }
  | { type: 'city'; name: string; id: string }
  | { type: 'view'; view: string; label: string; id: string };

const VIEW_OPTIONS = [
  { view: 'dashboard', label: 'Дашборд' },
  { view: 'statistics', label: 'Статистика' },
  { view: 'kanban', label: 'Канбан' },
  { view: 'tasks', label: 'Задачи' },
  { view: 'income', label: 'Доходы' },
  { view: 'map', label: 'Карта' },
  { view: 'calendar', label: 'Календарь' },
  { view: 'reports', label: 'Отчеты' },
  { view: 'useful', label: 'Полезное' },
  { view: 'tariffs', label: 'Тарифы' },
  { view: 'templates', label: 'Шаблоны' },
  { view: 'scripts', label: 'Скрипты' },
  { view: 'calculator', label: 'Калькулятор' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  contacts,
  notes,
  onSelectContact,
  onSelectNote,
  onSelectCity,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filter Logic
  const results = useMemo<ResultItem[]>(() => {
    if (!query.trim()) {
      // Default: Show views
      return VIEW_OPTIONS.map((v) => ({
        type: 'view',
        view: v.view,
        label: v.label,
        id: `view-${v.view}`,
      }));
    }

    const lowerQuery = query.toLowerCase();
    const items: ResultItem[] = [];

    // 1. Views
    VIEW_OPTIONS.forEach((v) => {
      if (v.label.toLowerCase().includes(lowerQuery)) {
        items.push({ type: 'view', view: v.view, label: v.label, id: `view-${v.view}` });
      }
    });

    // 2. Contacts (Top 5 matches)
    let contactMatches = 0;
    for (const c of contacts) {
      if (contactMatches >= 5) break;
      const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
      const phone = c.phoneNumber.replace(/\D/g, '');
      if (fullName.includes(lowerQuery) || phone.includes(lowerQuery)) {
        items.push({ type: 'contact', data: c, id: `contact-${c.id}` });
        contactMatches++;
      }
    }

    // 3. Notes (Top 3 matches)
    let noteMatches = 0;
    for (const n of notes) {
      if (noteMatches >= 3) break;
      if (
        n.title.toLowerCase().includes(lowerQuery) ||
        n.content.toLowerCase().includes(lowerQuery)
      ) {
        items.push({ type: 'note', data: n, id: `note-${n.id}` });
        noteMatches++;
      }
    }

    // 4. Cities (Exact start or contains)
    const uniqueCities = Array.from(new Set(contacts.map((c) => c.city).filter((c): c is string => !!c))) as string[];
    const matchedCities = uniqueCities
      .filter((city) => city.toLowerCase().includes(lowerQuery))
      .slice(0, 3);
    matchedCities.forEach((city) => {
      items.push({ type: 'city', name: city, id: `city-${city}` });
    });

    return items;
  }, [query, contacts, notes]);

  // Reset selection on query change
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Keyboard navigation within the palette
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
        // Small timeout to allow render
        setTimeout(() => inputRef.current?.focus(), 50);
    } else {
        setQuery('');
    }
  }, [isOpen]);

  // Auto-scroll to selected item
  useEffect(() => {
      if (listRef.current) {
          const selectedElement = listRef.current.children[selectedIndex] as HTMLElement;
          if (selectedElement) {
              selectedElement.scrollIntoView({ block: 'nearest' });
          }
      }
  }, [selectedIndex]);

  const handleSelect = (item: ResultItem) => {
    switch (item.type) {
      case 'contact':
        onSelectContact(item.data);
        break;
      case 'note':
        onSelectNote(item.data);
        break;
      case 'city':
        onSelectCity(item.name);
        break;
      case 'view':
        onNavigate(item.view);
        break;
    }
    onClose();
  };

  const getIcon = (type: ResultItem['type']) => {
    switch (type) {
      case 'contact':
        return <UserIcon size={18} />;
      case 'note':
        return <NotebookIcon size={18} />;
      case 'city':
        return <MapPinIcon size={18} />;
      case 'view':
        return <LayoutIcon size={18} />;
      default:
        return <SearchIcon size={18} />;
    }
  };

  const getTypeLabel = (type: ResultItem['type']) => {
      switch(type) {
          case 'contact': return 'Контакт';
          case 'note': return 'Заметка';
          case 'city': return 'Город';
          case 'view': return 'Раздел';
          default: return '';
      }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1 }}
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4"
        >
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
            onClick={onClose}
          ></div>

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.1 }}
            className="relative w-full max-w-2xl bg-base rounded-2xl shadow-2xl overflow-hidden border border-border-color flex flex-col max-h-[60vh]"
          >
            {/* Input Header */}
            <div className="flex items-center px-4 py-4 border-b border-border-color bg-base/50">
              <SearchIcon className="text-text-secondary w-5 h-5 mr-3" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск контактов, заметок, городов или команд..."
                className="flex-grow bg-transparent text-lg text-text-primary placeholder-text-secondary focus:outline-none"
              />
              <div className="hidden sm:flex items-center gap-1 text-xs text-text-secondary bg-shadow-inset px-2 py-1 rounded">
                <span className="text-[10px]">ESC</span>
              </div>
            </div>

            {/* Results List */}
            <div 
                ref={listRef}
                className="overflow-y-auto custom-scrollbar p-2 scroll-py-2"
            >
              {results.length > 0 ? (
                results.map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors duration-100 text-left group ${
                      index === selectedIndex
                        ? 'bg-accent text-white shadow-lg'
                        : 'text-text-primary hover:bg-shadow-light'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${index === selectedIndex ? 'bg-white/20' : 'bg-base shadow-neumorphic-inset'}`}>
                        <span className={index === selectedIndex ? 'text-white' : 'text-text-secondary'}>
                            {getIcon(item.type)}
                        </span>
                    </div>
                    
                    <div className="flex-grow min-w-0">
                      <div className="flex justify-between items-baseline">
                          <span className={`font-semibold text-sm truncate ${index === selectedIndex ? 'text-white' : 'text-text-primary'}`}>
                            {item.type === 'contact'
                              ? `${item.data.firstName} ${item.data.lastName}`
                              : item.type === 'note'
                              ? item.data.title
                              : item.type === 'city'
                              ? item.name
                              : item.label}
                          </span>
                          <span className={`text-[10px] uppercase font-bold tracking-wider opacity-60 ml-2 ${index === selectedIndex ? 'text-white' : 'text-text-secondary'}`}>
                              {getTypeLabel(item.type)}
                          </span>
                      </div>
                      
                      {(item.type === 'contact' || item.type === 'note') && (
                        <p className={`text-xs truncate opacity-80 ${index === selectedIndex ? 'text-white' : 'text-text-secondary'}`}>
                          {item.type === 'contact' ? item.data.phoneNumber : item.data.content}
                        </p>
                      )}
                    </div>
                    
                    {index === selectedIndex && (
                        <div className="hidden sm:block">
                            <CommandIcon size={14} className="opacity-70" />
                        </div>
                    )}
                  </button>
                ))
              ) : (
                <div className="text-center py-12 text-text-secondary">
                  <p>Ничего не найдено.</p>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="bg-base border-t border-border-color px-4 py-2 flex justify-between items-center text-[10px] text-text-secondary">
                <div className="flex gap-4">
                    <span><strong>↑↓</strong> для навигации</span>
                    <span><strong>Enter</strong> для выбора</span>
                </div>
                <span><strong>Esc</strong> закрыть</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

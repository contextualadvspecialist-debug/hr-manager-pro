
import React, { useState, useRef, useEffect } from 'react';
import { MenuIcon, XIcon, BarChartIcon, ListIcon, NotebookIcon, CheckSquareIcon, RubleIcon, TagIcon, SunIcon, MoonIcon, PaletteIcon, PrinterIcon, LayoutIcon, MapIcon, CalendarDaysIcon, SettingsIcon, BookOpenIcon, CalculatorIcon, PlusIcon, DownloadIcon, UploadIcon, FileIcon } from './icons';
import { NeumorphicButton } from './NeumorphicButton';

type View = 'dashboard' | 'statistics' | 'useful' | 'tasks' | 'income' | 'tariffs' | 'reports' | 'kanban' | 'map' | 'calendar' | 'templates' | 'scripts' | 'calculator';

interface HeaderProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  toggleSidebar: () => void;
  view: View;
  setView: (view: View) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  onOpenColorPicker: () => void;
  pendingActionsCount: number;
  onShowPending: () => void;
  onAdd: () => void;
  onImport: () => void;
  onExport: () => void;
  onExportPdf: () => void;
  onBackup: () => void;
  onRestore: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
    searchTerm, 
    setSearchTerm, 
    toggleSidebar, 
    view, 
    setView, 
    theme, 
    toggleTheme, 
    onOpenColorPicker, 
    pendingActionsCount, 
    onShowPending,
    onAdd,
    onImport,
    onExport,
    onExportPdf,
    onBackup,
    onRestore
}) => {
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setIsActionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header className="bg-base px-4 sticky top-0 z-30 h-16 flex items-center">
      <div className="flex items-center justify-between max-w-screen-2xl mx-auto w-full">
        <div className="flex items-center gap-4">
          {view === 'dashboard' && (
            <NeumorphicButton shape="circle" onClick={toggleSidebar} className="md:hidden !p-2">
               <MenuIcon />
            </NeumorphicButton>
          )}
          <div className="hidden md:flex items-baseline gap-2 select-none">
            <h1 className="text-2xl font-black tracking-tight text-neumorphic">HR Manager</h1>
            <h1 className="text-2xl font-black tracking-tight text-neumorphic-accent">PRO</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2">
                {/* 1. Dashboard */}
                <div className="relative">
                    <NeumorphicButton
                        onClick={() => setView('dashboard')}
                        className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap relative"
                        variant={view === 'dashboard' ? 'inner' : 'outer'}
                        title="Дашборд"
                    >
                        <ListIcon size={20} />
                    </NeumorphicButton>
                    {pendingActionsCount > 0 && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onShowPending(); }}
                            className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-error text-[10px] font-bold text-white shadow-md animate-pulse z-10 cursor-pointer hover:scale-110 transition-transform"
                            title="Показать ожидающие отправки"
                        >
                            {pendingActionsCount > 99 ? '99+' : pendingActionsCount}
                        </button>
                    )}
                </div>

                {/* 2. Statistics */}
                <NeumorphicButton
                    onClick={() => setView('statistics')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'statistics' ? 'inner' : 'outer'}
                    title="Статистика"
                >
                    <BarChartIcon size={20} />
                </NeumorphicButton>

                {/* 3. Kanban */}
                <NeumorphicButton
                    onClick={() => setView('kanban')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'kanban' ? 'inner' : 'outer'}
                    title="Канбан"
                >
                    <LayoutIcon size={20} />
                </NeumorphicButton>

                {/* 4. Income */}
                <NeumorphicButton
                    onClick={() => setView('income')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'income' ? 'inner' : 'outer'}
                    title="Доход"
                >
                    <RubleIcon size={20} />
                </NeumorphicButton>

                {/* 5. Calculator */}
                <NeumorphicButton
                    onClick={() => setView('calculator')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'calculator' ? 'inner' : 'outer'}
                    title="Калькулятор дохода"
                >
                    <CalculatorIcon size={20} />
                </NeumorphicButton>

                {/* 6. Calendar */}
                <NeumorphicButton
                    onClick={() => setView('calendar')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'calendar' ? 'inner' : 'outer'}
                    title="Календарь"
                >
                    <CalendarDaysIcon size={20} />
                </NeumorphicButton>

                {/* 7. Map */}
                 <NeumorphicButton
                    onClick={() => setView('map')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'map' ? 'inner' : 'outer'}
                    title="Карта"
                >
                    <MapIcon size={20} />
                </NeumorphicButton>

                {/* 8. Reports */}
                 <NeumorphicButton
                    onClick={() => setView('reports')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'reports' ? 'inner' : 'outer'}
                    title="Конструктор отчетов"
                >
                    <PrinterIcon size={20} />
                </NeumorphicButton>

                {/* 9. Tasks */}
                <NeumorphicButton
                    onClick={() => setView('tasks')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'tasks' ? 'inner' : 'outer'}
                    title="Задачи"
                >
                    <CheckSquareIcon size={20} />
                </NeumorphicButton>

                {/* 10. Useful */}
                <NeumorphicButton
                    onClick={() => setView('useful')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'useful' ? 'inner' : 'outer'}
                    title="Полезное"
                >
                    <NotebookIcon size={20} />
                </NeumorphicButton>

                {/* 11. Tariffs */}
                 <NeumorphicButton
                    onClick={() => setView('tariffs')}
                    className="flex items-center gap-2 !py-2 !px-3 whitespace-nowrap"
                    variant={view === 'tariffs' ? 'inner' : 'outer'}
                    title="Тарифы"
                >
                    <TagIcon size={20} />
                </NeumorphicButton>
            </div>
            
            <div className="relative w-full max-w-xs md:max-w-sm ml-4">
            <input
                type="text"
                placeholder="Поиск"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-10 py-2 rounded-xl bg-base text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset"
            />
            <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary pointer-events-none"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
            >
                <path
                fillRule="evenodd"
                d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                clipRule="evenodd"
                />
            </svg>
            {searchTerm && (
                <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition-colors focus:outline-none"
                aria-label="Очистить поиск"
                >
                <XIcon size={20} />
                </button>
            )}
            </div>
            <div className="flex items-center gap-2 pl-2">
                <NeumorphicButton
                    shape="circle"
                    onClick={onOpenColorPicker}
                    title="Изменить цветовую палитру"
                    className="!p-2"
                    aria-label="Изменить цветовую палитру"
                >
                    <PaletteIcon size={20} />
                </NeumorphicButton>
                <NeumorphicButton
                    shape="circle"
                    onClick={toggleTheme}
                    title={`Переключить на ${theme === 'light' ? 'темную' : 'светлую'} тему`}
                    className="!p-2"
                    aria-label={`Переключить на ${theme === 'light' ? 'темную' : 'светлую'} тему`}
                >
                    {theme === 'light' ? <MoonIcon size={20} /> : <SunIcon size={20} />}
                </NeumorphicButton>
                <NeumorphicButton
                    shape="circle"
                    onClick={() => setView('scripts')}
                    className="!p-2"
                    variant={view === 'scripts' ? 'inner' : 'outer'}
                    title="Скрипты и возражения"
                >
                    <BookOpenIcon size={20} />
                </NeumorphicButton>
                <NeumorphicButton
                    shape="circle"
                    onClick={() => setView('templates')}
                    className="!p-2"
                    variant={view === 'templates' ? 'inner' : 'outer'}
                    title="Редактор шаблонов сообщений"
                >
                    <SettingsIcon size={20} />
                </NeumorphicButton>
                
                {/* Action Menu (Moved from FloatingActions) */}
                <div className="relative" ref={actionMenuRef}>
                    <NeumorphicButton
                        shape="circle"
                        onClick={() => setIsActionMenuOpen(!isActionMenuOpen)}
                        className={`!p-2 ${isActionMenuOpen ? 'text-accent' : ''}`}
                        title="Меню действий"
                    >
                        <MenuIcon size={20} />
                    </NeumorphicButton>
                    
                    {isActionMenuOpen && (
                        <div className="absolute right-0 top-full mt-4 w-64 bg-base rounded-xl shadow-neumorphic border border-border-color z-50 overflow-hidden flex flex-col p-2 animate-fade-in-up">
                            <button onClick={() => { onAdd(); setIsActionMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors">
                                <PlusIcon size={18} /> Добавить контакт
                            </button>
                            <div className="h-px bg-border-color my-1 mx-2"></div>
                            <button onClick={() => { onExport(); setIsActionMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors">
                                <ListIcon size={18} /> Экспорт в Excel
                            </button>
                            <button onClick={() => { onExportPdf(); setIsActionMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors">
                                <PrinterIcon size={18} /> Экспорт в PDF
                            </button>
                            <div className="h-px bg-border-color my-1 mx-2"></div>
                            <button onClick={() => { onBackup(); setIsActionMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors">
                                <DownloadIcon size={18} /> Создать бекап
                            </button>
                            <button onClick={() => { onRestore(); setIsActionMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors">
                                <UploadIcon size={18} /> Восстановить
                            </button>
                            <div className="h-px bg-border-color my-1 mx-2"></div>
                            <button onClick={() => { onImport(); setIsActionMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors">
                                <FileIcon size={18} /> Импорт XLSX
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
      </div>
    </header>
  );
};

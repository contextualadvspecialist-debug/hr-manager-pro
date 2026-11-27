
import React, { useState, useEffect } from 'react';
import type { FilterConfig } from '../types';
import { XIcon } from './icons';
import { NeumorphicButton } from './NeumorphicButton';

interface SidebarProps {
  isOpen: boolean;
  toggleSidebar: () => void;
  filterOptions: {
    cities: string[];
    statuses: string[];
    vacancies: string[];
  };
  filters: FilterConfig;
  setFilters: React.Dispatch<React.SetStateAction<FilterConfig>>;
  onAddContact: () => void;
}

const FilterSection: React.FC<{ title?: string; options: string[]; selected: string[]; onChange: (newSelected: string[]) => void; layout?: 'wrap' | 'column'; contentClassName?: string }> = ({ title, options, selected, onChange, layout = 'wrap', contentClassName = '' }) => {
  const handleToggle = (option: string) => {
    const newSelected = selected.includes(option)
      ? selected.filter(item => item !== option)
      : [...selected, option];
    onChange(newSelected);
  };
  
  const containerClasses = layout === 'column' 
    ? "flex flex-col gap-2"
    : "flex flex-wrap gap-2";


  return (
    <div className="mb-6">
      {title && <h3 className="font-bold text-text-primary mb-3 text-lg">{title}</h3>}
      <div className={`${containerClasses} ${contentClassName}`}>
        {options.map(option => (
           <button
            key={option}
            onClick={() => handleToggle(option)}
            className={`focus:outline-none px-3 py-1 rounded-lg text-sm transition-all duration-200 ${
                layout === 'column' ? 'w-full text-left py-2' : ''
              } ${
              selected.includes(option)
                ? 'bg-base shadow-neumorphic-inset text-accent'
                : 'bg-base shadow-neumorphic-inset-sm text-text-secondary hover:text-text-primary active:shadow-neumorphic-sm'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
};


export const Sidebar: React.FC<SidebarProps> = ({ isOpen, toggleSidebar, filterOptions, filters, setFilters, onAddContact }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleFilterChange = (key: 'statuses' | 'vacancies', value: string[]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };
  
  const handleCityChange = (option: string) => {
    setFilters(prev => ({ ...prev, city: prev.city === option ? null : option }));
  };

  const handleDateChange = (value: string) => {
    setFilters(prev => ({ ...prev, registrationDate: value || null }));
  };

  const resetFilters = () => {
    setFilters({ city: null, statuses: [], vacancies: [], registrationDate: null });
  };
  
  const hasActiveFilters = !!filters.city || filters.statuses.length > 0 || filters.vacancies.length > 0 || !!filters.registrationDate;
  
  const statusOptions = ['Создан', 'Приглашен в ХАБ', 'Активный', 'Вернулся'];

  const formattedTime = currentTime.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const formattedSeconds = currentTime.toLocaleTimeString('ru-RU', { second: '2-digit' });
  const formattedDate = currentTime.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const formattedWeekday = currentTime.toLocaleDateString('ru-RU', { weekday: 'long' });

  return (
    <>
      <aside className={`fixed top-0 left-0 z-50 w-64 h-full bg-base p-6 shadow-neumorphic transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out md:transform-none md:relative md:w-full md:h-full rounded-2xl flex flex-col`}>
        
        <div className="flex-grow flex flex-col min-h-0">
          <div className="flex-shrink-0">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-text-primary">Фильтры</h2>
                <NeumorphicButton shape="circle" onClick={toggleSidebar} className="!p-2 md:hidden">
                    <XIcon />
                </NeumorphicButton>
            </div>
          </div>
          
          <div className="flex-grow overflow-y-auto custom-scrollbar -mr-2 pr-2">
            <div className="mb-6">
              <h3 className="font-bold text-text-primary mb-3 text-lg">Город</h3>
              <div className="pr-2 flex flex-col gap-2 overflow-y-auto custom-scrollbar h-32">
                  {filterOptions.cities.map(option => (
                  <button
                      key={option}
                      onClick={() => handleCityChange(option)}
                      className={`focus:outline-none px-3 py-2 rounded-lg text-sm w-full text-left transition-all duration-200 flex-shrink-0 ${
                      filters.city === option
                          ? 'bg-base shadow-neumorphic-inset text-accent'
                          : 'bg-base shadow-neumorphic-inset-sm text-text-secondary hover:text-text-primary active:shadow-neumorphic-sm'
                      }`}
                  >
                      {option}
                  </button>
                  ))}
              </div>
            </div>
            
            <div className="mb-6">
              <h3 className="font-bold text-text-primary mb-3 text-lg">Дата регистрации</h3>
                <div>
                    <input
                        type="date"
                        id="registrationDate"
                        value={filters.registrationDate || ''}
                        onChange={(e) => handleDateChange(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset"
                    />
                </div>
            </div>

            <FilterSection title="Статус" options={statusOptions} selected={filters.statuses} onChange={(val) => handleFilterChange('statuses', val)} />
            <FilterSection title="Вакансия" options={filterOptions.vacancies} selected={filters.vacancies} onChange={(val) => handleFilterChange('vacancies', val)} />
            
            {/* Clock Widget */}
            <div className="mt-6 mb-2">
               <div className="bg-base shadow-neumorphic-inset rounded-xl p-4 flex flex-col items-center justify-center text-center">
                  <div className="flex items-baseline justify-center">
                      <span className="text-3xl font-black text-text-primary tracking-tight">{formattedTime}</span>
                      <span className="text-sm font-bold text-accent ml-1 opacity-80 w-[1.5em] text-left">{formattedSeconds}</span>
                  </div>
                  <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-border-color to-transparent my-2 opacity-50"></div>
                  <div className="flex flex-col">
                      <span className="text-xs font-bold text-text-primary uppercase tracking-wider">{formattedWeekday}</span>
                      <span className="text-[10px] text-text-secondary font-medium">{formattedDate}</span>
                  </div>
               </div>
            </div>

          </div>

          <div className="mt-auto flex-shrink-0 pt-4 space-y-4">
            <div className="pt-4 border-t border-border-color flex flex-col gap-3">
              {hasActiveFilters && (
                <NeumorphicButton
                  onClick={resetFilters}
                  className="w-full !text-accent"
                >
                  Сбросить фильтры
                </NeumorphicButton>
              )}
              <NeumorphicButton
                onClick={onAddContact}
                className="w-full font-bold"
                variant="inner"
              >
                Добавить
              </NeumorphicButton>
            </div>
          </div>
        </div>

      </aside>
      {isOpen && <div onClick={toggleSidebar} className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"></div>}
    </>
  );
};

import React from 'react';
import { NeumorphicButton } from './NeumorphicButton';
import { SyncIcon } from './icons';
import type { SyncStatus, TariffSortConfig } from '../types';


interface TariffsSidebarProps {
  filterOptions: {
    cities: string[];
    leadTypes: string[];
  };
  filters: { city: string | null; leadType: string | null; };
  setFilters: React.Dispatch<React.SetStateAction<{ city: string | null; leadType: string | null; }>>;
  onSync: () => void;
  syncStatus: SyncStatus;
  sortConfig: TariffSortConfig;
  setSortConfig: (config: TariffSortConfig) => void;
}

export const TariffsSidebar: React.FC<TariffsSidebarProps> = ({ 
    filterOptions, 
    filters, 
    setFilters, 
    onSync,
    syncStatus,
    sortConfig,
    setSortConfig,
}) => {

  const handleCityChange = (city: string) => {
    setFilters(prev => ({ ...prev, city: prev.city === city ? null : city }));
  };

  const handleLeadTypeChange = (leadType: string) => {
    setFilters(prev => ({ ...prev, leadType: prev.leadType === leadType ? null : leadType }));
  };

  const resetFilters = () => {
    setFilters({ city: null, leadType: null });
  };
  
  const hasActiveFilters = !!filters.city || !!filters.leadType;
  
  const isSortingByCity = sortConfig?.key === 'city';

  const handleCitySortToggle = () => {
    if (isSortingByCity) {
      // Revert to default sort if already sorting by city
      setSortConfig({ key: 'ratePerOrder', direction: 'descending' });
    } else {
      // Set to sort by city alphabetically
      setSortConfig({ key: 'city', direction: 'ascending' });
    }
  };


  return (
    <aside className="w-full h-full rounded-2xl flex flex-col bg-base p-6 shadow-neumorphic">
      <div className="flex-grow flex flex-col min-h-0">
        <div className="flex-shrink-0">
          <h2 className="text-2xl font-bold text-text-primary mb-6">Фильтры</h2>
        </div>
        
        <div className="flex-grow overflow-y-auto custom-scrollbar -mr-2 pr-2">
          <div className="mb-6">
            <h3 className="font-bold text-text-primary mb-3 text-lg">Тип</h3>
            <div className="flex flex-col gap-2">
              {filterOptions.leadTypes.map(option => (
                <button
                  key={option}
                  onClick={() => handleLeadTypeChange(option)}
                  className={`px-3 py-2 rounded-lg text-sm w-full text-left transition-all duration-200 focus:outline-none ${
                    filters.leadType === option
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
            <h3 className="font-bold text-text-primary mb-3 text-lg">Город</h3>
            <div className="flex items-center justify-between mb-6">
              <span className="text-sm text-text-secondary">
                По алфавиту
              </span>
              <button
                onClick={handleCitySortToggle}
                className={`w-14 h-8 rounded-full flex items-center p-1 cursor-pointer transition-shadow duration-200 focus:outline-none ${isSortingByCity ? 'shadow-neumorphic-inset' : 'shadow-neumorphic'}`}
                aria-pressed={isSortingByCity}
              >
                <span className={`block w-6 h-6 rounded-full bg-text-primary shadow-sm transform transition-transform duration-200 ${isSortingByCity ? 'translate-x-6' : 'translate-x-0'}`}></span>
              </button>
            </div>
            <div className="pr-2 flex flex-col gap-2 overflow-y-auto custom-scrollbar h-48">
                {filterOptions.cities.map(option => (
                <button
                    key={option}
                    onClick={() => handleCityChange(option)}
                    className={`px-3 py-2 rounded-lg text-sm w-full text-left transition-all duration-200 flex-shrink-0 focus:outline-none ${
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
        </div>
      </div>
      
      <div className="mt-auto flex-shrink-0 pt-4 border-t border-border-color space-y-4">
        {hasActiveFilters && (
          <NeumorphicButton onClick={resetFilters} className="w-full !text-accent">
            Сбросить фильтры
          </NeumorphicButton>
        )}
        <NeumorphicButton onClick={onSync} disabled={syncStatus === 'syncing'} className="w-full flex items-center justify-center gap-2">
            <SyncIcon className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
            {syncStatus === 'syncing' ? 'Синхронизация...' : 'Синхронизировать'}
        </NeumorphicButton>
      </div>

    </aside>
  );
};
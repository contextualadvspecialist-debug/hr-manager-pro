
import React from 'react';
import { useTariffs } from '../hooks/useTariffs';
import type { ToastMessage } from '../types';
import { TariffsDataTable } from './TariffsDataTable';
import { TariffsSidebar } from './TariffsSidebar';

interface TariffsPageProps {
  addToast: (message: string, type: ToastMessage['type']) => void;
}

export const TariffsPage: React.FC<TariffsPageProps> = ({ addToast }) => {
  const { 
    tariffs, 
    filters, 
    setFilters, 
    filterOptions, 
    syncTariffsData, 
    syncStatus, 
    sortConfig, 
    setSortConfig,
  } = useTariffs(addToast);
  
  const handleManualSync = () => {
    syncTariffsData();
  };

  return (
    <div className="h-full w-full flex items-center justify-center">
      <div className="flex items-start gap-6 h-[calc(100vh-12.5rem)] w-full">
        {/* Left Column (Sidebar) */}
        <div className="w-72 flex-shrink-0 h-full">
          <TariffsSidebar
            filters={filters}
            setFilters={setFilters}
            filterOptions={filterOptions}
            onSync={handleManualSync}
            syncStatus={syncStatus}
            sortConfig={sortConfig}
            setSortConfig={setSortConfig}
          />
        </div>

        {/* Right Column (Table) */}
        <div className="flex-grow min-w-0 h-full flex flex-col">
          <div className="flex-grow flex flex-col overflow-hidden">
            <TariffsDataTable 
              tariffs={tariffs} 
              sortConfig={sortConfig}
              setSortConfig={setSortConfig}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

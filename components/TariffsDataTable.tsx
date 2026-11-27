
import React from 'react';
import type { Tariff, TariffSortConfig } from '../types';
import { ChevronUpIcon, ChevronDownIcon, RubleIcon, CalendarIcon, TagIcon } from './icons';
import { motion } from 'framer-motion';

interface TariffsDataTableProps {
  tariffs: Tariff[];
  sortConfig: TariffSortConfig;
  setSortConfig: (config: TariffSortConfig) => void;
}

const formatDate = (dateString: string): string => {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}/.test(dateString)) return dateString;
  const [year, month, day] = dateString.split('-');
  return `${day}.${month}.${year}`;
};

const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('ru-RU').format(num);
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

const TariffCard: React.FC<{ tariff: Tariff }> = ({ tariff }) => {
    return (
        <div className="bg-base rounded-2xl shadow-neumorphic p-5 flex flex-col gap-4 transition-transform duration-200 hover:-translate-y-1 border border-transparent hover:border-border-color/30 relative group overflow-hidden">
             {/* Decorative accent line */}
             <div className="absolute top-0 left-0 w-1.5 h-full bg-accent/20 group-hover:bg-accent transition-colors duration-300"></div>
             
             <div className="pl-2">
                {/* Header */}
                <div className="flex justify-between items-start mb-2">
                    <div className="flex flex-col overflow-hidden">
                        <h3 className="text-lg font-bold text-text-primary leading-tight truncate pr-2" title={tariff.city}>{tariff.city}</h3>
                        <span className="text-xs text-text-secondary mt-1 flex items-center gap-1 truncate">
                            <TagIcon size={10} /> {tariff.leadType}
                        </span>
                    </div>
                    {tariff.priority && tariff.priority.toLowerCase() !== 'нет' && (
                        <span className="px-2 py-1 rounded-lg bg-warning/10 text-warning text-[10px] font-bold border border-warning/20 flex-shrink-0">
                            {tariff.priority}
                        </span>
                    )}
                </div>

                {/* Metrics Grid (Inset Look) */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="bg-base shadow-neumorphic-inset rounded-xl p-2 flex flex-col justify-center items-center text-center">
                        <span className="text-[10px] text-text-secondary uppercase font-semibold">За заказ</span>
                        <span className="text-lg font-bold text-accent flex items-baseline gap-0.5">
                            {formatNumber(tariff.ratePerOrder)} <span className="text-xs">₽</span>
                        </span>
                    </div>
                     <div className="bg-base shadow-neumorphic-inset rounded-xl p-2 flex flex-col justify-center items-center text-center">
                        <span className="text-[10px] text-text-secondary uppercase font-semibold">База</span>
                        <span className="text-md font-bold text-text-primary flex items-baseline gap-0.5">
                            {formatNumber(tariff.baseRate)} <span className="text-xs">₽</span>
                        </span>
                    </div>
                </div>
                
                {/* Max Income Highlight */}
                <div className="bg-success/5 border border-success/10 rounded-xl p-2 flex justify-between items-center mb-3">
                    <span className="text-xs text-success font-semibold">Макс. доход</span>
                    <span className="text-sm font-bold text-success flex items-center gap-1">
                        {formatNumber(tariff.maxIncome)} <RubleIcon size={12}/>
                    </span>
                </div>

                {/* Footer Details */}
                <div className="flex flex-col gap-1 text-[10px] text-text-secondary">
                     <div className="flex justify-between items-center border-b border-border-color/50 pb-1">
                        <span className="flex items-center gap-1"><CalendarIcon size={10}/> Регистрация:</span>
                        <span>{formatDate(tariff.registeredFrom)} — {formatDate(tariff.registeredUntil)}</span>
                     </div>
                     <div className="flex justify-between items-center pt-1">
                        <span>Приватная ставка:</span>
                        <span className={tariff.privateRate && tariff.privateRate !== 'Нет' ? 'text-text-primary font-medium truncate max-w-[100px] text-right' : 'text-right'} title={tariff.privateRate}>
                            {tariff.privateRate}
                        </span>
                     </div>
                </div>
             </div>
        </div>
    )
}

const SortButton: React.FC<{ 
    label: string; 
    active: boolean; 
    direction: 'ascending' | 'descending'; 
    onClick: () => void 
}> = ({ label, active, direction, onClick }) => (
    <button
        onClick={onClick}
        className={`
            flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 whitespace-nowrap flex-shrink-0
            bg-base shadow-neumorphic-inset
            ${active 
                ? 'text-accent' 
                : 'text-text-secondary hover:text-text-primary opacity-80 hover:opacity-100'}
        `}
    >
        {label}
        {active && (
            direction === 'ascending' ? <ChevronUpIcon size={14} /> : <ChevronDownIcon size={14} />
        )}
    </button>
);

export const TariffsDataTable: React.FC<TariffsDataTableProps> = ({ tariffs, sortConfig, setSortConfig }) => {
    
    const handleSort = (key: keyof Tariff) => {
        let direction: 'ascending' | 'descending' = 'descending';
        if (sortConfig && sortConfig.key === key) {
            direction = sortConfig.direction === 'ascending' ? 'descending' : 'ascending';
        } else if (key === 'city') {
             direction = 'ascending';
        }
        setSortConfig({ key, direction });
    };

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Header / Sort Bar */}
            <div className="px-6 pt-2 pb-2 flex-shrink-0 z-10">
                <div className="flex items-center gap-4 overflow-x-auto custom-scrollbar pb-4">
                    <span className="text-text-primary font-bold text-sm whitespace-nowrap mr-2">Сортировка:</span>
                    <SortButton 
                        label="Ставка за заказ" 
                        active={sortConfig?.key === 'ratePerOrder'} 
                        direction={sortConfig?.direction || 'descending'} 
                        onClick={() => handleSort('ratePerOrder')} 
                    />
                    <SortButton 
                        label="Макс. доход" 
                        active={sortConfig?.key === 'maxIncome'} 
                        direction={sortConfig?.direction || 'descending'} 
                        onClick={() => handleSort('maxIncome')} 
                    />
                     <SortButton 
                        label="Город" 
                        active={sortConfig?.key === 'city'} 
                        direction={sortConfig?.direction || 'ascending'} 
                        onClick={() => handleSort('city')} 
                    />
                     <SortButton 
                        label="Базовая ставка" 
                        active={sortConfig?.key === 'baseRate'} 
                        direction={sortConfig?.direction || 'descending'} 
                        onClick={() => handleSort('baseRate')} 
                    />
                </div>
            </div>

            {/* Content Grid */}
            <div className="flex-grow overflow-y-auto custom-scrollbar px-6 pb-6 pt-2">
                 {tariffs && tariffs.length > 0 ? (
                    <motion.div 
                        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6"
                        variants={containerVariants}
                        initial="hidden"
                        animate="show"
                    >
                        {tariffs.map((tariff) => (
                            <motion.div key={tariff.id} variants={itemVariants}>
                                <TariffCard tariff={tariff} />
                            </motion.div>
                        ))}
                    </motion.div>
                 ) : (
                    <div className="flex flex-col items-center justify-center h-full text-text-secondary opacity-50">
                        <TagIcon size={64} className="mb-4" />
                        <p>Тарифы не найдены. Проверьте фильтры или синхронизируйте данные.</p>
                    </div>
                 )}
            </div>
        </div>
    );
};

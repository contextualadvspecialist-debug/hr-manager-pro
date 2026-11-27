
import React, { useState, useMemo, FC, useEffect } from 'react';
import { useIncome } from '../hooks/useIncome';
import type { IncomeRecord, SyncStatus, ToastMessage } from '../types';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, ArcElement, Filler, ScriptableContext
} from 'chart.js';
import { Doughnut, Line, Bar } from 'react-chartjs-2';
import { format, isValid, eachDayOfInterval, endOfMonth, eachMonthOfInterval } from 'date-fns';
// FIX: Changed import path for 'ru' locale to be more specific ('date-fns/locale/ru') to prevent module resolution errors.
import { ru } from 'date-fns/locale/ru';
import { NeumorphicButton } from './NeumorphicButton';
import { SyncIcon } from './icons';
import { Modal } from './Modal';
import { hexToRgba } from '../utils/color';
import { AnimatedCounter } from './AnimatedCounter';

// Local implementations to fix missing imports
const parseISO = (str: string) => new Date(str);
const startOfMonth = (date: Date | number) => {
    const d = new Date(date);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
};
const subMonths = (date: Date | number, amount: number) => {
    const d = new Date(date);
    d.setMonth(d.getMonth() - amount);
    return d;
};


ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler
);

const getChartColors = (accent: string) => [accent, '#00FF88', '#FFB800', '#FF4444', '#A066FF', '#FF66C4'];

const ChartCard: FC<{ title: string, children: React.ReactNode, className?: string, onClick?: () => void }> = ({ title, children, className = '', onClick }) => (
    <div 
        className={`bg-base rounded-2xl shadow-neumorphic p-4 md:p-6 h-96 flex flex-col ${className} ${onClick ? 'cursor-pointer hover:bg-shadow-dark transition-colors duration-200' : ''}`}
        onClick={onClick}
    >
        <h3 className="text-lg font-bold text-text-primary mb-4 text-center">{title}</h3>
        <div className="flex-grow relative">{children}</div>
    </div>
);

interface IncomePageProps {
  addToast: (message: string, type: ToastMessage['type']) => void;
  theme: 'light' | 'dark';
  accentColor: string;
}

interface ZoomedChartState {
  title: string;
  type: 'line' | 'bar' | 'doughnut';
  data: any;
  options: any;
}

export const IncomePage: FC<IncomePageProps> = ({ addToast, theme, accentColor }) => {
    const { incomeData, syncStatus, syncIncomeData } = useIncome();
    
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [timeRange, setTimeRange] = useState<'month' | 'all'>('month');
    const [isDefaultDateSet, setIsDefaultDateSet] = useState(false);
    const [zoomedChart, setZoomedChart] = useState<ZoomedChartState | null>(null);
    
    const getChartOptions = useMemo(() => {
        const isDark = theme === 'dark';
        const textColor = isDark ? '#B0B0B0' : '#5a6168';
        const gridColor = isDark ? 'rgba(176, 176, 176, 0.1)' : 'rgba(90, 97, 104, 0.1)';
        const tooltipBg = isDark ? '#2a2e33' : '#c8cdd3';
        const tooltipTitle = isDark ? '#E0E0E0' : '#31363c';
        const tooltipBorder = isDark ? '#3c424a' : '#a3b1c6';

        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: { display: false },
                tooltip: {
                    backgroundColor: tooltipBg, titleColor: tooltipTitle, bodyColor: textColor,
                    borderColor: tooltipBorder, borderWidth: 1
                }
            },
            scales: {
                x: { ticks: { color: textColor }, grid: { color: gridColor } },
                y: { ticks: { color: textColor }, grid: { color: gridColor } }
            }
        };
    }, [theme]);

    useEffect(() => {
        if (incomeData.length > 0 && !isDefaultDateSet) {
            const validDates = incomeData
                .map(d => parseISO(d.date))
                .filter(isValid);

            if (validDates.length > 0) {
                const latestDate = new Date(Math.max(...validDates.map(d => d.getTime())));
                setSelectedYear(latestDate.getFullYear());
                setSelectedMonth(latestDate.getMonth());
                setTimeRange('month');
            }
            setIsDefaultDateSet(true);
        }
    }, [incomeData, isDefaultDateSet]);

    const years = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const startYear = 2024;
        const yearOptions = [];
        for (let y = currentYear; y >= startYear; y--) {
            yearOptions.push(y);
        }
        return yearOptions;
    }, []);

    const months = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
        value: i, label: format(new Date(2000, i), 'LLLL', { locale: ru })
    })), []);

    const filteredData = useMemo(() => {
        if (timeRange === 'all') return incomeData;
        return incomeData.filter(d => {
            const date = parseISO(d.date);
            return isValid(date) && date.getFullYear() === selectedYear && date.getMonth() === selectedMonth;
        });
    }, [incomeData, selectedYear, selectedMonth, timeRange]);

    const periodTitle = useMemo(() => {
        if (timeRange === 'all') return '(За все время)';
        const date = new Date(selectedYear, selectedMonth);
        const monthName = format(date, 'LLLL', { locale: ru });
        return `(${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${selectedYear})`;
    }, [selectedYear, selectedMonth, timeRange]);

    const resetFilters = () => {
        setIsDefaultDateSet(false);
        setTimeRange('month');
    };

    const handleManualSync = async () => {
        try {
            const { addedCount } = await syncIncomeData();
            addToast(`Синхронизация завершена. Загружено ${addedCount} записей.`, 'success');
        } catch (error) {
            console.error("Manual income sync failed:", error);
            addToast('Ошибка при синхронизации данных о доходах.', 'error');
        }
    };

    const metrics = useMemo(() => {
        const totalPayout = filteredData.reduce((sum, d) => sum + d.payout, 0);
        const totalDeliveries = filteredData.reduce((sum, d) => sum + d.deliveryCount, 0);
        const uniqueCouriers = new Set(filteredData.map(d => d.fullName)).size;
        const avgPayoutPerDelivery = totalDeliveries > 0 ? (totalPayout / totalDeliveries) : 0;

        return {
            totalPayout, totalDeliveries, uniqueCouriers, avgPayoutPerDelivery
        };
    }, [filteredData]);

    const { incomeDynamics, topCouriersData, incomeByCityData, payoutStructureData } = useMemo(() => {
        const dynamicChartColors = getChartColors(accentColor);
        const emptyChart = { labels: [], datasets: [{ data: [] }] };
        if (incomeData.length === 0) {
            return {
                incomeDynamics: { type: 'bar' as const, data: emptyChart },
                topCouriersData: emptyChart,
                incomeByCityData: emptyChart,
                payoutStructureData: emptyChart,
            };
        }
        
        let chartType: 'line' | 'bar';
        let dynamicsData;
        
        // Gradient helper
        const createGradient = (context: ScriptableContext<'line'>, color: string) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, hexToRgba(color, 0.5));
            gradient.addColorStop(1, hexToRgba(color, 0));
            return gradient;
        };

        if (timeRange === 'all') {
            chartType = 'line';
            const monthlyIncome: Record<string, number> = {};
            const validTimestamps = incomeData.map(d => parseISO(d.date).getTime()).filter(t => !isNaN(t));
            if (validTimestamps.length > 0) {
                const startDate = new Date(Math.min(...validTimestamps));
                const monthsInterval = eachMonthOfInterval({ start: startDate, end: new Date() });
                monthsInterval.forEach(m => monthlyIncome[format(m, 'MMM yyyy', { locale: ru })] = 0);
            }
            incomeData.forEach(d => {
                const date = parseISO(d.date);
                if (isValid(date)) {
                    const key = format(date, 'MMM yyyy', { locale: ru });
                    if(monthlyIncome.hasOwnProperty(key)) {
                        monthlyIncome[key] += d.payout;
                    }
                }
            });
            dynamicsData = {
                labels: Object.keys(monthlyIncome),
                datasets: [{ 
                    label: 'Доход',
                    data: Object.values(monthlyIncome), 
                    borderColor: accentColor, 
                    backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, accentColor), 
                    fill: true, 
                    tension: 0.4 
                }]
            };
        } else {
            chartType = 'bar';
            const currentDate = new Date(selectedYear, selectedMonth);
            const prevMonthDate = subMonths(currentDate, 1);
            const prevMonthYear = prevMonthDate.getFullYear();
            const prevMonth = prevMonthDate.getMonth();

            const prevMonthData = incomeData.filter(d => {
                const date = parseISO(d.date);
                return isValid(date) && date.getFullYear() === prevMonthYear && date.getMonth() === prevMonth;
            });

            const currentMonthIncome = filteredData.reduce((sum, d) => sum + d.payout, 0);
            const prevMonthIncome = prevMonthData.reduce((sum, d) => sum + d.payout, 0);

            const currentMonthLabel = format(currentDate, 'LLLL yyyy', { locale: ru });
            const prevMonthLabel = format(prevMonthDate, 'LLLL yyyy', { locale: ru });

            dynamicsData = {
                labels: [
                    currentMonthLabel.charAt(0).toUpperCase() + currentMonthLabel.slice(1),
                    prevMonthLabel.charAt(0).toUpperCase() + prevMonthLabel.slice(1)
                ],
                datasets: [{
                    label: 'Доход',
                    data: [currentMonthIncome, prevMonthIncome],
                    backgroundColor: [accentColor, '#00FF88']
                }]
            };
        }
        
        const courierPayouts: Record<string, number> = {};
        filteredData.forEach(d => courierPayouts[d.fullName] = (courierPayouts[d.fullName] || 0) + d.payout);
        const top5Couriers = Object.entries(courierPayouts).sort((a, b) => b[1] - a[1]).slice(0, 5);
        
        const cityPayouts: Record<string, number> = {};
        filteredData.forEach(d => cityPayouts[d.city] = (cityPayouts[d.city] || 0) + d.payout);
        const sortedCities = Object.entries(cityPayouts).sort((a,b) => b[1] - a[1]);

        const payoutBuckets = { '1-20': 0, '21-40': 0, '41-60': 0, '61-80': 0, '81-100': 0 };
        filteredData.forEach(d => {
            const c = d.deliveryCount;
            if (c <= 20) payoutBuckets['1-20'] += d.payout;
            else if (c <= 40) payoutBuckets['21-40'] += d.payout;
            else if (c <= 60) payoutBuckets['41-60'] += d.payout;
            else if (c <= 80) payoutBuckets['61-80'] += d.payout;
            else if (c <= 100) payoutBuckets['81-100'] += d.payout;
        });

        const doughnutBorderColor = theme === 'dark' ? '#31363c' : '#E0E5EC';

        return {
            incomeDynamics: { type: chartType, data: dynamicsData },
            topCouriersData: {
                labels: top5Couriers.map(c => c[0]),
                datasets: [{ data: top5Couriers.map(c => c[1]), backgroundColor: dynamicChartColors.slice(0, 5) }]
            },
            incomeByCityData: {
                labels: sortedCities.map(c => c[0]),
                datasets: [{ data: sortedCities.map(c => c[1]), backgroundColor: dynamicChartColors, borderColor: doughnutBorderColor, borderWidth: 4 }]
            },
            payoutStructureData: {
                labels: Object.keys(payoutBuckets),
                datasets: [{ label: 'Доход', data: Object.values(payoutBuckets), backgroundColor: '#00FF88' }]
            }
        };
    }, [filteredData, timeRange, selectedYear, selectedMonth, incomeData, theme, accentColor]);

    const zoomedChartOptions = {
        ...getChartOptions,
        plugins: {
            ...getChartOptions.plugins,
            legend: {
                display: true,
                position: 'bottom' as const,
                labels: {
                    color: getChartOptions.scales.x.ticks.color,
                    boxWidth: 12,
                    padding: 20,
                    font: { size: 12 }
                }
            },
        },
    };

    return (
        <div className="flex-grow p-4 md:p-6 overflow-y-auto custom-scrollbar">
            <h2 className="text-3xl font-bold text-text-primary mb-6">Доход</h2>
            {/* Filters */}
            <div className="bg-base shadow-neumorphic rounded-2xl p-4 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                    <select value={selectedYear} onChange={e => { setSelectedYear(parseInt(e.target.value)); setTimeRange('month'); }} className="w-full px-3 py-2 rounded-lg bg-base text-text-primary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset appearance-none">
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <select value={selectedMonth} onChange={e => { setSelectedMonth(parseInt(e.target.value)); setTimeRange('month'); }} className="w-full px-3 py-2 rounded-lg bg-base text-text-primary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset appearance-none">
                        {months.map(m => <option key={m.value} value={m.value}>{m.label.charAt(0).toUpperCase() + m.label.slice(1)}</option>)}
                    </select>
                    <NeumorphicButton onClick={() => setTimeRange('all')} variant={timeRange === 'all' ? 'inner' : 'outer'} className="w-full">За все время</NeumorphicButton>
                    <NeumorphicButton onClick={resetFilters} className="w-full">Сбросить</NeumorphicButton>
                    <NeumorphicButton onClick={handleManualSync} disabled={syncStatus === 'syncing'} className="w-full flex items-center justify-center gap-2">
                        <SyncIcon className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
                        {syncStatus === 'syncing' ? 'Обновление...' : 'Обновить'}
                    </NeumorphicButton>
                </div>
            </div>
            
            {/* Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Общий доход {periodTitle}</h3>
                    <p className="text-4xl font-bold text-accent">
                        <AnimatedCounter value={metrics.totalPayout} formatter={(val) => val.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })} />
                    </p>
                </div>
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Количество доставок {periodTitle}</h3>
                    <p className="text-4xl font-bold text-accent">
                        <AnimatedCounter value={metrics.totalDeliveries} formatter={(val) => val.toLocaleString('ru-RU')} />
                    </p>
                </div>
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Уникальные курьеры {periodTitle}</h3>
                    <p className="text-4xl font-bold text-accent">
                        <AnimatedCounter value={metrics.uniqueCouriers} />
                    </p>
                </div>
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Средняя выплата за 1 доставку</h3>
                    <p className="text-4xl font-bold text-accent">
                        <AnimatedCounter value={metrics.avgPayoutPerDelivery} formatter={(val) => val.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB' })} />
                    </p>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <ChartCard 
                    title={`Динамика дохода ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Динамика дохода ${periodTitle}`, type: incomeDynamics.type, data: incomeDynamics.data, options: zoomedChartOptions })}
                >
                    {incomeDynamics.type === 'line' ? (
                        <Line options={getChartOptions} data={incomeDynamics.data} />
                    ) : (
                        <Bar options={getChartOptions} data={incomeDynamics.data} />
                    )}
                </ChartCard>
                <ChartCard 
                    title={`Топ 5 курьеров по доходу ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Топ 5 курьеров по доходу ${periodTitle}`, type: 'bar', data: topCouriersData, options: {...zoomedChartOptions, indexAxis: 'y'} })}
                >
                    <Bar options={{...getChartOptions, indexAxis: 'y' as const}} data={topCouriersData} />
                </ChartCard>
                <ChartCard 
                    title={`Доход по городам ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Доход по городам ${periodTitle}`, type: 'doughnut', data: incomeByCityData, options: {...zoomedChartOptions, plugins: { ...zoomedChartOptions.plugins, legend: {...zoomedChartOptions.plugins.legend, position: 'right'}}} })}
                >
                    <Doughnut options={{...getChartOptions, plugins: { legend: { position: 'right' as const, labels: { color: getChartOptions.scales.x.ticks.color, boxWidth: 12, padding: 10 } } }}} data={incomeByCityData} />
                </ChartCard>
                <ChartCard 
                    title={`Структура выплат (по кол-ву доставок)`}
                    onClick={() => setZoomedChart({ title: `Структура выплат (по кол-ву доставок)`, type: 'bar', data: payoutStructureData, options: zoomedChartOptions })}
                >
                    <Bar options={getChartOptions} data={payoutStructureData} />
                </ChartCard>
            </div>

            {/* Table */}
            <div className="bg-base rounded-2xl shadow-neumorphic p-4 overflow-hidden flex flex-col h-[500px]">
                <h3 className="text-lg font-bold text-text-primary mb-4 text-center">Детальные данные {periodTitle}</h3>
                <div className="overflow-auto custom-scrollbar flex-grow">
                    <table className="w-full text-sm text-left text-text-secondary min-w-[700px]">
                        <thead className="text-xs text-accent uppercase bg-base sticky top-0">
                            <tr>
                                <th className="px-4 py-2">Дата</th><th className="px-4 py-2">ФИО</th><th className="px-4 py-2">Город</th>
                                <th className="px-4 py-2 text-center">Доставки</th><th className="px-4 py-2 text-right">Выплата</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredData.length > 0 ? filteredData.sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime()).map(d => (
                                <tr key={d.id} className="bg-base border-b border-border-color">
                                    <td className="px-4 py-2">{format(parseISO(d.date), 'dd.MM.yyyy')}</td>
                                    <td className="px-4 py-2 text-text-primary">{d.fullName}</td>
                                    <td className="px-4 py-2">{d.city}</td>
                                    <td className="px-4 py-2 text-center">{d.deliveryCount}</td>
                                    <td className="px-4 py-2 text-right font-semibold text-success">{d.payout.toLocaleString('ru-RU')} ₽</td>
                                </tr>
                            )) : (
                                <tr><td colSpan={5} className="text-center py-8 text-text-secondary">Нет данных за выбранный период.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <Modal
              isOpen={zoomedChart !== null}
              onClose={() => setZoomedChart(null)}
              title={zoomedChart?.title || 'Увеличенный просмотр'}
              size="xl"
            >
                <div className="h-[70vh] relative">
                    {zoomedChart?.type === 'line' && <Line data={zoomedChart.data} options={zoomedChart.options} />}
                    {zoomedChart?.type === 'bar' && <Bar data={zoomedChart.data} options={zoomedChart.options} />}
                    {zoomedChart?.type === 'doughnut' && <Doughnut data={zoomedChart.data} options={zoomedChart.options} />}
                </div>
            </Modal>
        </div>
    );
};

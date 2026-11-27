
import React, { useState, useMemo, useRef } from 'react';
import type { Contact, ToastMessage } from '../types';
import { NeumorphicButton } from './NeumorphicButton';
import { PrinterIcon, DownloadIcon } from './icons';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    ScriptableContext,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { isValid, format, differenceInDays, eachDayOfInterval } from 'date-fns';
import { ru } from 'date-fns/locale/ru';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { AnimatedCounter } from './AnimatedCounter';
import { hexToRgba } from '../utils/color';

// Local implementations to fix missing imports
const parseISO = (str: string) => new Date(str);
const startOfMonth = (date: Date | number) => {
    const d = new Date(date);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
};

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

interface ReportsPageProps {
    contacts: Contact[];
    filterOptions: {
        cities: string[];
        vacancies: string[];
    };
    accentColor: string;
    theme: 'light' | 'dark';
    addToast: (message: string, type: ToastMessage['type']) => void;
}

const isActive = (contact: Contact): boolean => {
    const lowerStatus = String(contact.status || '').toLowerCase();
    return lowerStatus === 'активный';
};

// Helper for Heatmap colors
const getHeatmapColor = (percentage: number) => {
    if (percentage === 0) return 'bg-gray-50 text-gray-400';
    if (percentage < 10) return 'bg-green-50 text-green-800';
    if (percentage < 20) return 'bg-green-100 text-green-800';
    if (percentage < 30) return 'bg-green-200 text-green-900';
    if (percentage < 40) return 'bg-green-300 text-green-900';
    if (percentage < 50) return 'bg-green-400 text-white';
    return 'bg-green-500 text-white';
};

export const ReportsPage: React.FC<ReportsPageProps> = ({ contacts, filterOptions, accentColor, theme, addToast }) => {
    // Initialize dates using local time to avoid UTC shifts when setting default values
    const today = new Date();
    
    // Helper to get YYYY-MM-DD string from local date
    const toDateString = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const [startDate, setStartDate] = useState(toDateString(new Date(today.getFullYear(), 0, 1))); // Default to start of year
    const [endDate, setEndDate] = useState(toDateString(today));
    
    // Config for what to show
    const [showMetrics, setShowMetrics] = useState({
        total: true,
        active: true,
        conversion: true,
        invited: true,
        avgTime: false,
        stale: false,
        changedMind: false,
        activationRate: false,
    });
    
    const [showCharts, setShowCharts] = useState({
        dynamics: true,
        status: true,
        city: false,
    });

    const [showAdvanced, setShowAdvanced] = useState({
        cohorts: false
    });
    
    const [reportTitle, setReportTitle] = useState('Отчет по эффективности');
    const [isExporting, setIsExporting] = useState(false);
    const reportRef = useRef<HTMLDivElement>(null);

    const filteredContacts = useMemo(() => {
        return contacts.filter(c => {
            // 1. Validate date existence
            if (!c.registrationDate) return false;
            
            // 2. Date Filter using strict string comparison (YYYY-MM-DD)
            if (c.registrationDate < startDate) return false;
            if (c.registrationDate > endDate) return false;

            return true;
        });
    }, [contacts, startDate, endDate]);

    const metrics = useMemo(() => {
        const total = filteredContacts.length;
        const active = filteredContacts.filter(isActive).length;
        const invited = filteredContacts.filter(c => String(c.status).toLowerCase() === 'приглашен в хаб' || isActive(c)).length;
        const conversion = total > 0 ? parseFloat(((active / total) * 100).toFixed(1)) : 0;
        const activationRate = invited > 0 ? parseFloat(((active / invited) * 100).toFixed(1)) : 0;
        
        const changedMind = filteredContacts.filter(c => c.changedMind).length;
        
        // Stale calculation: Not active AND older than 7 days from registration OR last update
        const now = new Date();
        const stale = filteredContacts.filter(c => {
            if (isActive(c)) return false;
            if (c.changedMind) return false; // Don't count valid rejections as stale
            
            const dateStr = c.registrationDate;
            const regDate = parseISO(dateStr);
            
            if (!isValid(regDate)) return false;
            return differenceInDays(now, regDate) > 7;
        }).length;

        let totalDays = 0;
        let countWithDates = 0;
        filteredContacts.forEach(c => {
             if (c.activationDate && c.registrationDate) {
                 const start = parseISO(c.registrationDate);
                 const act = parseISO(c.activationDate);
                 if (isValid(start) && isValid(act)) {
                     const diff = differenceInDays(act, start);
                     if (diff >= 0) {
                         totalDays += diff;
                         countWithDates++;
                     }
                 }
             }
        });
        const avgTime = countWithDates > 0 ? parseFloat((totalDays / countWithDates).toFixed(1)) : 0;

        return { total, active, invited, conversion, avgTime, changedMind, stale, activationRate };
    }, [filteredContacts]);

    const chartsData = useMemo(() => {
        // Dynamics
        const start = parseISO(startDate);
        const end = parseISO(endDate);
        
        let days: Date[] = [];
        if (isValid(start) && isValid(end) && start <= end) {
             days = eachDayOfInterval({ start, end });
        }

        const labels = days.map(d => format(d, 'dd.MM'));

        // Helper to count contacts for a specific day based on a condition
        const getDailyCount = (conditionFn: (c: Contact) => boolean) => {
            return days.map(d => {
                const dateStr = format(d, 'yyyy-MM-dd');
                return filteredContacts.filter(c => c.registrationDate === dateStr && conditionFn(c)).length;
            });
        };
        
        // Gradient helper
        const createGradient = (context: ScriptableContext<'line'>, color: string) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 200);
            gradient.addColorStop(0, hexToRgba(color, 0.5));
            gradient.addColorStop(1, hexToRgba(color, 0));
            return gradient;
        };

        const dynamicsDatasets = [];

        if (showMetrics.total) {
            dynamicsDatasets.push({
                label: 'Всего',
                data: getDailyCount(() => true),
                borderColor: accentColor,
                backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, accentColor),
                fill: true,
                tension: 0.4,
                pointRadius: 2,
            });
        }

        if (showMetrics.active) {
            dynamicsDatasets.push({
                label: 'Активные',
                data: getDailyCount(isActive),
                borderColor: '#00C853',
                backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, '#00C853'),
                fill: true,
                tension: 0.4,
                pointRadius: 2,
            });
        }

        if (showMetrics.invited) {
            dynamicsDatasets.push({
                label: 'Приглашены',
                data: getDailyCount(c => String(c.status).toLowerCase() === 'приглашен в хаб' || isActive(c)),
                borderColor: '#FFB800',
                backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, '#FFB800'),
                fill: true,
                tension: 0.4,
                pointRadius: 2,
            });
        }

        const dynamicsData = {
            labels,
            datasets: dynamicsDatasets
        };

        // Status
        const statusCounts = { 'Создан': 0, 'Приглашен в ХАБ': 0, 'Активный': 0 };
        filteredContacts.forEach(c => {
            const s = String(c.status).toLowerCase();
            if (s === 'создан') statusCounts['Создан']++;
            else if (s === 'приглашен в хаб') statusCounts['Приглашен в ХАБ']++;
            else if (isActive(c)) statusCounts['Активный']++;
        });
        const statusData = {
            labels: Object.keys(statusCounts),
            datasets: [{
                data: Object.values(statusCounts),
                backgroundColor: [accentColor, '#FFB800', '#00C853'],
                borderWidth: 0
            }]
        };

        // City
        const cityCounts: Record<string, number> = {};
        filteredContacts.forEach(c => {
            cityCounts[c.city] = (cityCounts[c.city] || 0) + 1;
        });
        const sortedCities = Object.entries(cityCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);
        const cityData = {
            labels: sortedCities.map(c => c[0]),
            datasets: [{
                label: 'Кандидаты',
                data: sortedCities.map(c => c[1]),
                backgroundColor: accentColor,
            }]
        };

        return { dynamicsData, statusData, cityData };
    }, [filteredContacts, startDate, endDate, accentColor, showMetrics]);

    // Cohort Analysis Calculation
    const cohortData = useMemo(() => {
        if (!showAdvanced.cohorts) return [];

        const cohorts: Record<string, { 
            total: number; 
            activated_w1: number; // < 7 days
            activated_w2: number; // < 14 days
            activated_m1: number; // < 30 days
            active_total: number;
            dateObj: Date; 
        }> = {};

        filteredContacts.forEach(c => {
            if (!c.registrationDate) return;
            const regDate = parseISO(c.registrationDate);
            if (!isValid(regDate)) return;

            const cohortKey = format(regDate, 'LLLL yyyy', { locale: ru });
            
            if (!cohorts[cohortKey]) {
                cohorts[cohortKey] = { 
                    total: 0, 
                    activated_w1: 0, 
                    activated_w2: 0, 
                    activated_m1: 0,
                    active_total: 0, 
                    dateObj: startOfMonth(regDate) 
                };
            }

            cohorts[cohortKey].total++;

            if (isActive(c)) {
                cohorts[cohortKey].active_total++;
                
                if (c.activationDate) {
                    const actDate = parseISO(c.activationDate);
                    if (isValid(actDate)) {
                        const days = differenceInDays(actDate, regDate);
                        if (days <= 7) cohorts[cohortKey].activated_w1++;
                        if (days <= 14) cohorts[cohortKey].activated_w2++;
                        if (days <= 30) cohorts[cohortKey].activated_m1++;
                    }
                }
            }
        });

        return Object.entries(cohorts)
            .map(([name, data]) => ({ name, ...data }))
            .sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());

    }, [filteredContacts, showAdvanced.cohorts]);

    const handleExportPDF = async () => {
        if (!reportRef.current) return;
        setIsExporting(true);
        try {
            const original = reportRef.current;
            
            // Standard A4 dimensions
            const pdfWidth = 210;
            const pdfHeight = 297;

            // Strategy: Clone, Remove Constraints, Capture full scroll height
            const clone = original.cloneNode(true) as HTMLElement;
            
            // Fix Canvases (Chart.js)
            const originalCanvases = original.querySelectorAll('canvas');
            const cloneCanvases = clone.querySelectorAll('canvas');
            originalCanvases.forEach((origCanvas, index) => {
                const cloneCanvas = cloneCanvases[index];
                if (cloneCanvas) {
                    const ctx = cloneCanvas.getContext('2d');
                    if (ctx) {
                        cloneCanvas.width = origCanvas.width;
                        cloneCanvas.height = origCanvas.height;
                        ctx.drawImage(origCanvas, 0, 0);
                    }
                }
            });

            // Setup Ghost
            clone.style.position = 'fixed';
            clone.style.top = '0';
            clone.style.left = '-10000px'; 
            clone.style.width = '210mm'; 
            clone.style.minHeight = '297mm';
            clone.style.height = 'auto'; // Allow expanding
            clone.style.overflow = 'visible'; 
            clone.classList.add('bg-white');
            
            document.body.appendChild(clone);

            const fullHeight = clone.scrollHeight;
            const fullWidth = clone.scrollWidth;

            const canvas = await html2canvas(clone, {
                scale: 2, 
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff', 
                width: fullWidth,
                height: fullHeight,
                windowWidth: fullWidth,
                windowHeight: fullHeight,
                x: 0,
                y: 0,
                scrollY: 0
            });
            
            document.body.removeChild(clone);
            
            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            // If height exceeds A4 significantly, we might need pagination, but currently sticking to single page strict A4 fit or squeeze
            // The prompt requests "no cropping", implying reliable capture.
            // If the content is natively longer than A4, we need to handle pages.
            
            const imgHeightInPdf = (canvas.height * pdfWidth) / canvas.width;
            let heightLeft = imgHeightInPdf;
            let position = 0;

            pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeightInPdf);
            heightLeft -= pdfHeight;

            while (heightLeft > 0) {
                position = heightLeft - imgHeightInPdf;
                pdf.addPage();
                pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeightInPdf);
                heightLeft -= pdfHeight;
            }

            pdf.save(`Report_${startDate}_${endDate}.pdf`);
            addToast('Отчет успешно экспортирован!', 'success');
        } catch (error) {
            console.error('Export failed:', error);
            addToast('Ошибка при создании PDF.', 'error');
        } finally {
            setIsExporting(false);
        }
    };

    const toggleMetric = (key: keyof typeof showMetrics) => {
        setShowMetrics(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleChart = (key: keyof typeof showCharts) => {
        setShowCharts(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleAdvanced = (key: keyof typeof showAdvanced) => {
        setShowAdvanced(prev => ({ ...prev, [key]: !prev[key] }));
    };
    
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 0 }, // Disable animation for clean capture
        plugins: {
            legend: { position: 'bottom' as const },
        }
    };

    const formatDateDisplay = (isoString: string) => {
        if (!isoString) return '';
        const [year, month, day] = isoString.split('-');
        return `${day}.${month}.${year}`;
    }

    return (
        <main className="flex-grow w-full flex items-start gap-4 h-full overflow-hidden">
            {/* Left Sidebar: Controls */}
            <aside className="w-72 flex-shrink-0 flex flex-col h-[calc(100%-2rem)] my-4 ml-4 overflow-y-auto custom-scrollbar bg-base p-6 shadow-neumorphic rounded-2xl">
                <h2 className="text-xl font-bold text-text-primary mb-4">Конструктор</h2>
                
                <div className="space-y-4">
                    {/* Date Range */}
                    <div>
                        <h3 className="font-bold text-text-primary mb-1 text-xs">Период</h3>
                        <div className="space-y-1.5">
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-base text-text-primary focus:outline-none shadow-neumorphic-inset text-xs" />
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-base text-text-primary focus:outline-none shadow-neumorphic-inset text-xs" />
                        </div>
                    </div>
                    
                    {/* Report Title */}
                     <div>
                        <h3 className="font-bold text-text-primary mb-1 text-xs">Название</h3>
                        <input type="text" value={reportTitle} onChange={e => setReportTitle(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-base text-text-primary focus:outline-none shadow-neumorphic-inset text-xs" />
                    </div>

                    {/* Metrics Toggle */}
                    <div>
                        <h3 className="font-bold text-text-primary mb-1 text-xs">Метрики</h3>
                        <div className="space-y-1">
                            {[
                                { key: 'total', label: 'Всего регистраций' },
                                { key: 'active', label: 'Активные курьеры' },
                                { key: 'conversion', label: 'Общая конверсия (%)' },
                                { key: 'invited', label: 'Приглашены в ХАБ' },
                                { key: 'activationRate', label: 'Активация из ХАБа (%)' },
                                { key: 'stale', label: 'Зависшие (&gt;7 дней)' },
                                { key: 'changedMind', label: 'Передумали' },
                                { key: 'avgTime', label: 'Ср. время активации' },
                            ].map(m => (
                                <label key={m.key} className="flex items-center gap-2 cursor-pointer hover:bg-shadow-light p-1 rounded-md transition-colors">
                                    <input type="checkbox" checked={showMetrics[m.key as keyof typeof showMetrics]} onChange={() => toggleMetric(m.key as keyof typeof showMetrics)} className="w-3.5 h-3.5 accent-accent" />
                                    <span className="text-xs text-text-secondary">{m.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Charts Toggle */}
                    <div>
                        <h3 className="font-bold text-text-primary mb-1 text-xs">Графики</h3>
                        <div className="space-y-1">
                            <label className="flex items-center gap-2 cursor-pointer hover:bg-shadow-light p-1 rounded-md transition-colors">
                                <input type="checkbox" checked={showCharts.dynamics} onChange={() => toggleChart('dynamics')} className="w-3.5 h-3.5 accent-accent" />
                                <span className="text-xs text-text-secondary">Динамика регистраций</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer hover:bg-shadow-light p-1 rounded-md transition-colors">
                                <input type="checkbox" checked={showCharts.status} onChange={() => toggleChart('status')} className="w-3.5 h-3.5 accent-accent" />
                                <span className="text-xs text-text-secondary">Статусы (Пончик)</span>
                            </label>
                             <label className="flex items-center gap-2 cursor-pointer hover:bg-shadow-light p-1 rounded-md transition-colors">
                                <input type="checkbox" checked={showCharts.city} onChange={() => toggleChart('city')} className="w-3.5 h-3.5 accent-accent" />
                                <span className="text-xs text-text-secondary">Топ городов</span>
                            </label>
                        </div>
                    </div>

                     {/* Advanced Toggle */}
                     <div>
                        <h3 className="font-bold text-text-primary mb-1 text-xs">Расширенная аналитика</h3>
                        <div className="space-y-1">
                            <label className="flex items-center gap-2 cursor-pointer hover:bg-shadow-light p-1 rounded-md transition-colors">
                                <input type="checkbox" checked={showAdvanced.cohorts} onChange={() => toggleAdvanced('cohorts')} className="w-3.5 h-3.5 accent-accent" />
                                <span className="text-xs text-text-secondary">Когортный анализ</span>
                            </label>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-border-color">
                        <NeumorphicButton onClick={handleExportPDF} disabled={isExporting} className="w-full flex justify-center gap-2 !text-accent font-bold !py-2 !text-xs">
                            {isExporting ? <span className="animate-spin"><PrinterIcon size={16} /></span> : <DownloadIcon size={16} />}
                            {isExporting ? 'Создание PDF...' : 'Скачать PDF'}
                        </NeumorphicButton>
                    </div>
                </div>
            </aside>

            {/* Right Area: Preview (What you see is what you get) */}
            <div className="flex-grow h-full overflow-y-auto custom-scrollbar bg-shadow-light p-4 flex justify-center">
                 {/* The A4 Paper */}
                <div 
                    id="report-preview"
                    ref={reportRef}
                    className="bg-white text-black shadow-xl p-[5mm] w-[210mm] min-h-[297mm] flex flex-col gap-4 relative"
                    style={{ fontFamily: 'Arial, sans-serif' }} // Enforce standard font for PDF consistency
                >
                    {/* Header */}
                    <div className="border-b-2 border-gray-200 pb-2 flex justify-between items-end">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800 mb-1">{reportTitle}</h1>
                            <p className="text-xs text-gray-500">Период: {formatDateDisplay(startDate)} — {formatDateDisplay(endDate)}</p>
                        </div>
                        <div className="text-right">
                             <div className="text-lg font-bold text-[#4ECDC4]">HR Manager PRO</div>
                             <p className="text-[10px] text-gray-400">Сгенерировано: {format(new Date(), 'dd.MM.yyyy HH:mm')}</p>
                        </div>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-3 gap-3">
                        {showMetrics.total && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Всего регистраций</p>
                                <p className="text-2xl font-bold text-gray-800 mt-1">
                                    <AnimatedCounter value={metrics.total} duration={500} />
                                </p>
                            </div>
                        )}
                        {showMetrics.active && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Активные курьеры</p>
                                <p className="text-2xl font-bold text-[#00C853] mt-1">
                                    <AnimatedCounter value={metrics.active} duration={500} />
                                </p>
                            </div>
                        )}
                        {showMetrics.conversion && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Общая конверсия</p>
                                <p className="text-2xl font-bold text-blue-500 mt-1">
                                    <AnimatedCounter value={metrics.conversion} duration={500} formatter={(v) => `${v}%`} />
                                </p>
                            </div>
                        )}
                        {showMetrics.invited && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Приглашены в ХАБ</p>
                                <p className="text-2xl font-bold text-[#FFAB00] mt-1">
                                    <AnimatedCounter value={metrics.invited} duration={500} />
                                </p>
                            </div>
                        )}
                         {showMetrics.activationRate && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Активация из ХАБа</p>
                                <p className="text-2xl font-bold text-indigo-500 mt-1">
                                    <AnimatedCounter value={metrics.activationRate} duration={500} formatter={(v) => `${v}%`} />
                                </p>
                            </div>
                        )}
                        {showMetrics.stale && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Зависшие (&gt;7 дн.)</p>
                                <p className="text-2xl font-bold text-amber-600 mt-1">
                                    <AnimatedCounter value={metrics.stale} duration={500} />
                                </p>
                            </div>
                        )}
                        {showMetrics.changedMind && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Передумали</p>
                                <p className="text-2xl font-bold text-red-500 mt-1">
                                    <AnimatedCounter value={metrics.changedMind} duration={500} />
                                </p>
                            </div>
                        )}
                         {showMetrics.avgTime && (
                            <div className="border border-gray-200 rounded p-2 bg-gray-50">
                                <p className="text-[10px] text-gray-500 uppercase font-semibold">Ср. время активации</p>
                                <p className="text-2xl font-bold text-purple-500 mt-1">
                                    <AnimatedCounter value={metrics.avgTime} duration={500} formatter={(v) => `${v} дн.`} />
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Charts Section */}
                    <div className="flex flex-col gap-4">
                        {showCharts.dynamics && (
                            <div className="h-48 w-full border border-gray-100 rounded p-2">
                                <h4 className="text-xs font-bold text-gray-700 mb-2 text-center">Динамика регистраций</h4>
                                <div className="h-full w-full relative">
                                     <Line data={chartsData.dynamicsData} options={chartOptions} />
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                             {showCharts.status && (
                                <div className="h-48 w-full border border-gray-100 rounded p-2">
                                    <h4 className="text-xs font-bold text-gray-700 mb-2 text-center">Распределение по статусам</h4>
                                    <div className="h-full w-full relative flex justify-center">
                                        <Doughnut data={chartsData.statusData} options={chartOptions} />
                                    </div>
                                </div>
                            )}
                             {showCharts.city && (
                                <div className="h-48 w-full border border-gray-100 rounded p-2">
                                    <h4 className="text-xs font-bold text-gray-700 mb-2 text-center">Топ городов</h4>
                                    <div className="h-full w-full relative">
                                        <Bar data={chartsData.cityData} options={{...chartOptions, indexAxis: 'y' as const}} />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                     {/* Cohort Analysis Section */}
                    {showAdvanced.cohorts && cohortData.length > 0 && (
                        <div className="w-full mt-2 mb-4 bg-white break-inside-avoid">
                            <h4 className="text-xs font-bold text-gray-700 mb-2 border-b border-gray-100 pb-1">Когортный анализ (Эффективность активации по месяцам)</h4>
                            <div className="w-full rounded border border-gray-200 bg-white overflow-hidden">
                                <table className="w-full text-[8px] text-center border-collapse table-fixed">
                                    <thead className="bg-gray-100 text-gray-600 font-semibold">
                                        <tr>
                                            <th className="py-1 px-0.5 text-left w-[25%]">Когорта</th>
                                            <th className="py-1 px-0.5 w-[15%]">Всего</th>
                                            <th className="py-1 px-0.5 w-[15%]">1 нед.</th>
                                            <th className="py-1 px-0.5 w-[15%]">2 нед.</th>
                                            <th className="py-1 px-0.5 w-[15%]">1 мес.</th>
                                            <th className="py-1 px-0.5 w-[15%]">Итого</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {cohortData.map((row) => {
                                            const pW1 = row.total > 0 ? Math.round((row.activated_w1 / row.total) * 100) : 0;
                                            const pW2 = row.total > 0 ? Math.round((row.activated_w2 / row.total) * 100) : 0;
                                            const pM1 = row.total > 0 ? Math.round((row.activated_m1 / row.total) * 100) : 0;
                                            const pTotal = row.total > 0 ? Math.round((row.active_total / row.total) * 100) : 0;

                                            return (
                                                <tr key={row.name} className="border-b border-gray-100 last:border-none hover:bg-gray-50 transition-colors">
                                                    <td className="py-1 px-0.5 text-left font-medium text-gray-700 capitalize truncate whitespace-nowrap" title={row.name}>{row.name}</td>
                                                    <td className="py-1 px-0.5 text-gray-600 bg-gray-50">{row.total}</td>
                                                    <td className={`py-1 px-0.5 ${getHeatmapColor(pW1)}`}>{pW1}%</td>
                                                    <td className={`py-1 px-0.5 ${getHeatmapColor(pW2)}`}>{pW2}%</td>
                                                    <td className={`py-1 px-0.5 ${getHeatmapColor(pM1)}`}>{pM1}%</td>
                                                    <td className="py-1 px-0.5 font-bold text-gray-800 bg-blue-50 border-l border-gray-200">{pTotal}%</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            <p className="text-[7px] text-gray-400 mt-1 italic">* Процент кандидатов, активировавшихся в течение указанного срока с момента регистрации.</p>
                        </div>
                    )}
                    
                    {/* Footer */}
                    <div className="mt-auto border-t pt-2 text-center text-[8px] text-gray-400">
                        Отчет сгенерирован автоматически системой HR Manager PRO.
                    </div>
                </div>
            </div>
        </main>
    );
};

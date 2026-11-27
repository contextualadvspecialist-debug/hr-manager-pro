
import React, { useState, useMemo, FC } from 'react';
import type { Contact } from '../types';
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
  Filler,
  ScriptableContext,
} from 'chart.js';
import { Doughnut, Line, Bar } from 'react-chartjs-2';
import { format, isValid, differenceInDays, getDaysInMonth, isBefore, eachMonthOfInterval, differenceInCalendarMonths, isAfter, isEqual } from 'date-fns';
// FIX: Changed import path for 'ru' locale to be more specific.
import { ru } from 'date-fns/locale/ru';
import { NeumorphicButton } from './NeumorphicButton';
import { Modal } from './Modal';
import type { ChartData, ChartOptions } from 'chart.js';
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

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

interface StatisticsPageProps {
  contacts: Contact[];
  filterOptions: {
    cities: string[];
    statuses: string[];
    vacancies: string[];
  };
  theme: 'light' | 'dark';
  accentColor: string;
}

interface ZoomedChartState {
  title: string;
  type: 'line' | 'bar' | 'doughnut' | 'table-city' | 'table-vacancy';
  data: any;
  options: any;
}

const getChartColors = (accent: string) => [accent, '#00FF88', '#FFB800', '#FF4444', '#A066FF', '#FF66C4'];

const ChartCard: FC<{ title: string, children: React.ReactNode, className?: string, onClick?: () => void }> = ({ title, children, className = '', onClick }) => (
    <div 
      className={`bg-base rounded-2xl shadow-neumorphic p-4 md:p-6 h-96 flex flex-col ${className} ${onClick ? 'cursor-pointer hover:bg-shadow-dark transition-colors duration-300' : ''}`}
      onClick={onClick}
    >
        <h3 className="text-lg font-bold text-text-primary mb-4 text-center">{title}</h3>
        <div className="flex-grow relative">
            {children}
        </div>
    </div>
);


interface EffectivenessData {
    name: string;
    total: number;
    active: number;
    conversion: number;
}

const ConversionTable: FC<{ data: EffectivenessData[], title: string }> = ({ data, title }) => (
    <div className="overflow-auto custom-scrollbar h-full">
        <table className="w-full text-sm text-left text-text-secondary">
            <thead className="text-xs text-accent uppercase bg-base sticky top-0">
                <tr>
                    <th scope="col" className="px-4 py-2">{title}</th>
                    <th scope="col" className="px-4 py-2 text-center">Всего</th>
                    <th scope="col" className="px-4 py-2 text-center">Активных</th>
                    <th scope="col" className="px-4 py-2 text-center">Конверсия</th>
                </tr>
            </thead>
            <tbody>
                {data.length > 0 ? data.map(item => (
                    <tr key={item.name} className="bg-base border-b border-border-color">
                        <td className="px-4 py-2 font-medium text-text-primary whitespace-nowrap">{item.name}</td>
                        <td className="px-4 py-2 text-center">{item.total}</td>
                        <td className="px-4 py-2 text-center">{item.active}</td>
                        <td className="px-4 py-2 text-center font-semibold text-accent">{item.conversion}%</td>
                    </tr>
                )) : (
                    <tr>
                        <td colSpan={4} className="text-center py-8 text-text-secondary">Нет данных для отображения.</td>
                    </tr>
                )}
            </tbody>
        </table>
    </div>
);

const isActive = (contact: Contact): boolean => {
    const lowerStatus = String(contact.status || '').toLowerCase();
    return lowerStatus === 'активный';
};

export const StatisticsPage: FC<StatisticsPageProps> = ({ contacts, filterOptions, theme, accentColor }) => {
    const today = new Date();
    const [selectedYear, setSelectedYear] = useState(today.getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(today.getMonth()); // 0-11
    const [selectedCity, setSelectedCity] = useState('Все города');
    const [timeRange, setTimeRange] = useState<'month' | 'all'>('month');
    const [effectivenessTab, setEffectivenessTab] = useState<'city' | 'vacancy'>('city');
    const [zoomedChart, setZoomedChart] = useState<ZoomedChartState | null>(null);
    
    const getChartOptions = useMemo(() => {
        const isDark = theme === 'dark';
        const textColor = isDark ? '#B0B0B0' : '#5a6168';
        const gridColor = isDark ? 'rgba(176, 176, 176, 0.1)' : 'rgba(90, 97, 104, 0.1)';
        const tooltipBg = isDark ? '#2a2e33' : '#c8cdd3';
        const tooltipTitle = isDark ? '#E0E0E0' : '#31363c';
        const tooltipBorder = isDark ? '#3c424a' : '#a3b1c6';
        const doughnutBorder = isDark ? '#31363c' : '#E0E5EC';

        return {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
              legend: {
                  position: 'bottom' as const,
                  labels: {
                      color: textColor,
                      boxWidth: 12,
                      padding: 20,
                      font: {
                          size: 12,
                      },
                      usePointStyle: true,
                      pointStyle: 'circle',
                  }
              },
              title: {
                  display: false,
              },
              tooltip: {
                  backgroundColor: tooltipBg,
                  titleColor: tooltipTitle,
                  bodyColor: textColor,
                  borderColor: tooltipBorder,
                  borderWidth: 1,
                  padding: 10,
                  cornerRadius: 8,
                  displayColors: true,
                  usePointStyle: true,
              }
          },
          scales: {
              x: {
                  ticks: { color: textColor },
                  grid: { color: gridColor, drawBorder: false }
              },
              y: {
                  ticks: { color: textColor },
                  grid: { color: gridColor, drawBorder: false }
              }
          },
          doughnutBorderColor: doughnutBorder,
          elements: {
              line: {
                  tension: 0.4 // Smooth curves
              },
              point: {
                  radius: 0,
                  hitRadius: 10,
                  hoverRadius: 5
              }
          }
        };
    }, [theme]);

    const years = useMemo(() => {
        const currentYear = today.getFullYear();
        const startYear = 2024;
        const yearOptions = [];
        for (let y = currentYear; y >= startYear; y--) {
            yearOptions.push(y);
        }
        return yearOptions;
    }, [today]);

    const months = useMemo(() => {
        return Array.from({ length: 12 }, (_, i) => ({
            value: i,
            label: format(new Date(2000, i), 'LLLL', { locale: ru }),
        }));
    }, []);

    const filteredContacts = useMemo(() => {
        const startOfAllTime = new Date(2024, 8, 1); // September is month 8 (0-indexed)

        return contacts.filter(contact => {
            const regDate = parseISO(contact.registrationDate);
            if (!isValid(regDate)) return false;

            if (timeRange === 'all') {
                if (isBefore(regDate, startOfAllTime)) return false;
            } else {
                if (regDate.getFullYear() !== selectedYear) return false;
                if (regDate.getMonth() !== selectedMonth) return false;
            }
            
            if (selectedCity !== 'Все города' && contact.city !== selectedCity) {
                return false;
            }
            return true;
        });
    }, [contacts, selectedYear, selectedMonth, selectedCity, timeRange]);

    const cityFilteredContacts = useMemo(() => {
        if (selectedCity === 'Все города') return contacts;
        return contacts.filter(c => c.city === selectedCity);
    }, [contacts, selectedCity]);

    const periodTitle = useMemo(() => {
        if (timeRange === 'all') {
            return '(За все время)';
        }
        const date = new Date(selectedYear, selectedMonth);
        const monthName = format(date, 'LLLL', { locale: ru });
        const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);
        return `(${capitalizedMonth} ${selectedYear})`;
    }, [selectedYear, selectedMonth, timeRange]);

    const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedYear(parseInt(e.target.value, 10));
        setTimeRange('month');
    };

    const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedMonth(parseInt(e.target.value, 10));
        setTimeRange('month');
    };
    
    const resetFilters = () => {
        setSelectedYear(today.getFullYear());
        setSelectedMonth(today.getMonth());
        setSelectedCity('Все города');
        setTimeRange('month');
    };
    
    const handleSetAllTime = () => {
        setTimeRange('all');
    };

    const metrics = useMemo(() => {
        const activeContacts = filteredContacts.filter(isActive);
        
        let totalDaysToActivate = 0;
        const activatedContactsWithDates = filteredContacts.filter(c => c.activationDate && c.registrationDate);
    
        activatedContactsWithDates.forEach(c => {
            const regDate = parseISO(c.registrationDate);
            const actDate = parseISO(c.activationDate!);
            if (isValid(regDate) && isValid(actDate)) {
                const diff = differenceInDays(actDate, regDate);
                if (diff >= 0) {
                    totalDaysToActivate += diff;
                }
            }
        });
        
        const averageTimeToActivation = activatedContactsWithDates.length > 0
            ? Math.round(totalDaysToActivate / activatedContactsWithDates.length)
            : 0;
        
        return {
            total: filteredContacts.length,
            active: activeContacts.length,
            averageTimeToActivation,
            overallConversion: filteredContacts.length > 0 ? parseFloat(((activeContacts.length / filteredContacts.length) * 100).toFixed(1)) : 0,
        };
    }, [filteredContacts]);

    const { 
        registrationLineData, 
        statusDoughnutData, 
        cityDoughnutData, 
        vacancyBarData, 
        funnelChartData, 
        cityEffectiveness,
        vacancyEffectiveness,
        funnelSnapshotData
    } = useMemo(() => {
        const dynamicChartColors = getChartColors(accentColor);
        let finalRegistrationLineData;
        
        // Helper function to create gradient
        const createGradient = (context: ScriptableContext<'line'>, color: string) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 400);
            gradient.addColorStop(0, hexToRgba(color, 0.5));
            gradient.addColorStop(1, hexToRgba(color, 0));
            return gradient;
        };

        if (timeRange === 'all') {
            const start = new Date(2024, 8, 1);
            const end = new Date();
            const monthInterval = eachMonthOfInterval({ start, end });
            
            const monthlyCounts = monthInterval.reduce((acc, month) => {
                const key = format(month, 'MMM yyyy', { locale: ru });
                acc[key] = 0;
                return acc;
            }, {} as Record<string, number>);

            filteredContacts.forEach(contact => {
                const regDate = parseISO(contact.registrationDate);
                if (isValid(regDate)) {
                    const key = format(regDate, 'MMM yyyy', { locale: ru });
                    if (monthlyCounts.hasOwnProperty(key)) {
                        monthlyCounts[key]++;
                    }
                }
            });

            finalRegistrationLineData = {
                labels: Object.keys(monthlyCounts),
                datasets: [{ 
                    label: 'Регистрации', 
                    data: Object.values(monthlyCounts), 
                    borderColor: accentColor, 
                    backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, accentColor), 
                    fill: true, 
                    tension: 0.4 
                }]
            };

        } else {
            const chartDate = new Date(selectedYear, selectedMonth);
            const daysInMonth = getDaysInMonth(chartDate);
            const dailyLabels = Array.from({ length: daysInMonth }, (_, i) => format(new Date(selectedYear, selectedMonth, i + 1), 'dd.MM'));
            const dailyRegistrations = new Array(daysInMonth).fill(0);

            filteredContacts.forEach(contact => {
                const regDate = parseISO(contact.registrationDate);
                if (isValid(regDate)) {
                    const dayOfMonth = regDate.getDate() - 1;
                    if (dayOfMonth >= 0 && dayOfMonth < daysInMonth) {
                        dailyRegistrations[dayOfMonth]++;
                    }
                }
            });
            
             finalRegistrationLineData = {
                labels: dailyLabels,
                datasets: [{ 
                    label: 'Регистрации', 
                    data: dailyRegistrations, 
                    borderColor: accentColor, 
                    backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, accentColor), 
                    fill: true, 
                    tension: 0.4 
                }]
            };
        }


        const statusCounts = { 'Создан': 0, 'Приглашен в ХАБ': 0, 'Активный': 0 };
        const cityCounts: Record<string, number> = {};
        const vacancyCounts: Record<string, number> = {};
        const snapshotCounts: Record<string, number> = {};
        
        const funnel = {
            total: filteredContacts.length,
            invited: 0,
            active: 0,
        };
        
        filteredContacts.forEach(contact => {
            const lowerStatus = String(contact.status).toLowerCase();
            // Aggregate for "Распределение по статусам"
            if (lowerStatus === 'создан') statusCounts['Создан']++;
            else if (lowerStatus === 'приглашен в хаб') statusCounts['Приглашен в ХАБ']++;
            else if (isActive(contact)) statusCounts['Активный']++;
            
            // Aggregate for "Воронка конверсии"
            if (isActive(contact)) {
                funnel.active++;
                funnel.invited++;
            } else if (lowerStatus === 'приглашен в хаб') {
                funnel.invited++;
            }

            // Aggregate for city/vacancy charts
            const city = contact.city || 'Не указан';
            cityCounts[city] = (cityCounts[city] || 0) + 1;
            const vacancy = contact.vacancy || 'Не указана';
            vacancyCounts[vacancy] = (vacancyCounts[vacancy] || 0) + 1;
            
            // --- Logic for "Снимок воронки" ---
            const statusStr = contact.status || 'Не указан';
            let statusGroup: string;

            if (isActive(contact)) {
                statusGroup = 'Активный';
            } else {
                const currentLowerStatus = statusStr.toLowerCase();
                if (currentLowerStatus === 'создан') {
                    statusGroup = 'Создан';
                } else if (currentLowerStatus === 'приглашен в хаб') {
                    statusGroup = 'Приглашен в ХАБ';
                } else {
                    statusGroup = statusStr;
                }
            }
            snapshotCounts[statusGroup] = (snapshotCounts[statusGroup] || 0) + 1;
        });

        const funnelOrder = ['Создан', 'Приглашен в ХАБ', 'Активный'];
        const sortedSnapshot = Object.entries(snapshotCounts).sort(([a], [b]) => {
            const indexA = funnelOrder.indexOf(a);
            const indexB = funnelOrder.indexOf(b);
            if (indexA === -1 && indexB === -1) return a.localeCompare(b);
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            return indexA - indexB;
        });

        const finalFunnelSnapshotData = {
            labels: sortedSnapshot.map(item => item[0]),
            datasets: [{
                label: 'Текущее кол-во кандидатов',
                data: sortedSnapshot.map(item => item[1]),
                backgroundColor: dynamicChartColors,
            }]
        };
        
        const calculateEffectiveness = (key: 'city' | 'vacancy') => {
            const counts: Record<string, { total: number; active: number }> = {};
            filteredContacts.forEach(c => {
                const groupName = c[key] || `Не указан${key === 'city' ? '' : 'а'}`;
                if (!counts[groupName]) counts[groupName] = { total: 0, active: 0 };
                counts[groupName].total++;
                if (isActive(c)) counts[groupName].active++;
            });

            return Object.entries(counts).map(([name, data]) => ({
                name,
                ...data,
                conversion: data.total > 0 ? parseFloat(((data.active / data.total) * 100).toFixed(1)) : 0,
            })).sort((a, b) => b.conversion - a.conversion);
        };
        
        const sortedCities = Object.entries(cityCounts).sort(([, a], [, b]) => b - a);
        const top5Cities = sortedCities.slice(0, 5);
        if (sortedCities.length > 5) {
            const otherCitiesCount = sortedCities.slice(5).reduce((sum, [, count]) => sum + count, 0);
            top5Cities.push(['Другие', otherCitiesCount]);
        }
        
        const sortedVacancies = Object.entries(vacancyCounts).sort(([, a], [, b]) => a - b);
        
        return {
            registrationLineData: finalRegistrationLineData,
            statusDoughnutData: {
                labels: Object.keys(statusCounts),
                datasets: [{ data: Object.values(statusCounts), backgroundColor: dynamicChartColors, borderColor: getChartOptions.doughnutBorderColor, borderWidth: 4 }]
            },
            cityDoughnutData: {
                labels: top5Cities.map(c => c[0]),
                datasets: [{ data: top5Cities.map(c => c[1]), backgroundColor: dynamicChartColors.slice(0, top5Cities.length), borderColor: getChartOptions.doughnutBorderColor, borderWidth: 4 }]
            },
            vacancyBarData: {
                labels: sortedVacancies.map(v => v[0]),
                datasets: [{ label: 'Кол-во кандидатов', data: sortedVacancies.map(v => v[1]), backgroundColor: accentColor }]
            },
            funnelChartData: {
                labels: ['Всего', 'Приглашено', 'Активные'],
                datasets: [{ label: 'Кандидаты', data: [funnel.total, funnel.invited, funnel.active], backgroundColor: [accentColor, '#FFB800', '#00FF88'] }]
            },
            cityEffectiveness: calculateEffectiveness('city'),
            vacancyEffectiveness: calculateEffectiveness('vacancy'),
            funnelSnapshotData: finalFunnelSnapshotData
        };
    }, [filteredContacts, selectedYear, selectedMonth, timeRange, getChartOptions, accentColor]);

    const { 
        conversionLineData, 
        staleCandidatesData,
        candidateFlowData,
    } = useMemo(() => {
        // Gradient helper
        const createGradient = (context: ScriptableContext<'line'>, color: string) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 400);
            gradient.addColorStop(0, hexToRgba(color, 0.5));
            gradient.addColorStop(1, hexToRgba(color, 0));
            return gradient;
        };

        // --- Conversion Dynamics Calculation ---
        let finalConversionLineData;
    
        if (timeRange === 'all') {
            const start = new Date(2024, 8, 1);
            const end = new Date();
            const monthInterval = eachMonthOfInterval({ start, end });
            
            const conversionDynamics: { labels: string[]; data: number[] } = { labels: [], data: [] };
    
            monthInterval.forEach(month => {
                const monthKey = format(month, 'MMM yyyy', { locale: ru });
                const contactsInMonth = cityFilteredContacts.filter(c => {
                    const regDate = parseISO(c.registrationDate);
                    return isValid(regDate) && regDate.getFullYear() === month.getFullYear() && regDate.getMonth() === month.getMonth();
                });
    
                const total = contactsInMonth.length;
                const active = contactsInMonth.filter(isActive).length;
                const conversion = total > 0 ? parseFloat(((active / total) * 100).toFixed(1)) : 0;
                conversionDynamics.labels.push(monthKey);
                conversionDynamics.data.push(conversion);
            });
            
            finalConversionLineData = {
                labels: conversionDynamics.labels,
                datasets: [{
                    label: 'Конверсия',
                    data: conversionDynamics.data,
                    borderColor: '#00FF88',
                    backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, '#00FF88'),
                    fill: true,
                    tension: 0.4
                }]
            };
        } else { // timeRange === 'month'
            const chartDate = new Date(selectedYear, selectedMonth);
            const daysInMonth = getDaysInMonth(chartDate);
            const dailyLabels = Array.from({ length: daysInMonth }, (_, i) => format(new Date(selectedYear, selectedMonth, i + 1), 'dd.MM'));
            const dailyConversions = new Array(daysInMonth).fill(0);
    
            for (let i = 0; i < daysInMonth; i++) {
                const day = i + 1;
                const contactsOnDay = filteredContacts.filter(c => {
                    const regDate = parseISO(c.registrationDate);
                    return isValid(regDate) && regDate.getDate() === day;
                });
                
                const total = contactsOnDay.length;
                const active = contactsOnDay.filter(isActive).length;
                dailyConversions[i] = total > 0 ? parseFloat(((active / total) * 100).toFixed(1)) : 0;
            }
            
            finalConversionLineData = {
                labels: dailyLabels,
                datasets: [{
                    label: 'Конверсия',
                    data: dailyConversions,
                    borderColor: '#00FF88',
                    backgroundColor: (context: ScriptableContext<'line'>) => createGradient(context, '#00FF88'),
                    fill: true,
                    tension: 0.4
                }]
            };
        }

        // --- Stale Candidates Calculation ---
        // Use filteredContacts to respect the date filter (month/year)
        // filteredContacts already respects the selectedCity, so no extra filtering needed
        const staleCandidates = filteredContacts.filter(c => {
            if (isActive(c)) return false;
            // Don't count explicit rejections as "stale"
            if (c.changedMind) return false;
            const dateToCompare = c.lastUpdated ? parseISO(c.lastUpdated) : parseISO(c.registrationDate);
            if (!isValid(dateToCompare)) return false;
            const daysSinceUpdate = differenceInDays(today, dateToCompare);
            return daysSinceUpdate > 7;
        });
        
        const breakdownKey = selectedCity === 'Все города' ? 'city' : 'vacancy';
        const breakdownTitle = selectedCity === 'Все города' ? 'по городам' : `по вакансиям (${selectedCity})`;

        const staleCounts: Record<string, number> = {};
        staleCandidates.forEach(c => {
            const key = c[breakdownKey] || `Не указан${breakdownKey === 'city' ? '' : 'а'}`;
            staleCounts[key] = (staleCounts[key] || 0) + 1;
        });

        const sortedStale = Object.entries(staleCounts).sort(([, a], [, b]) => a - b);
        
        // --- Candidate Flow Analysis Calculation ---
        let finalCandidateFlowData;

        if (timeRange === 'all') {
            const flowStart = new Date(2024, 8, 1);
            const flowEnd = new Date();
            const flowMonthInterval = eachMonthOfInterval({ start: flowStart, end: flowEnd });
            const flowLabels = flowMonthInterval.map(month => format(month, 'MMM yyyy', { locale: ru }));
            
            const newCandidatesByMonth = new Array(flowLabels.length).fill(0);
            const invitedCandidatesByMonth = new Array(flowLabels.length).fill(0);
            const activatedCandidatesByMonth = new Array(flowLabels.length).fill(0);

            // The cohort is defined by registration date.
            // We analyze contacts based on the city filter, over all time.
            cityFilteredContacts.forEach(c => {
                const regDate = parseISO(c.registrationDate);
                if (isValid(regDate) && !isBefore(regDate, flowStart)) {
                    const monthIndex = differenceInCalendarMonths(regDate, flowStart);
                    if (monthIndex >= 0 && monthIndex < flowLabels.length) {
                        newCandidatesByMonth[monthIndex]++;
                        const status = String(c.status).toLowerCase();
                        if (isActive(c)) {
                            activatedCandidatesByMonth[monthIndex]++;
                            invitedCandidatesByMonth[monthIndex]++;
                        } else if (status === 'приглашен в хаб') {
                            invitedCandidatesByMonth[monthIndex]++;
                        }
                    }
                }
            });
            
            finalCandidateFlowData = {
                labels: flowLabels,
                datasets: [
                    { label: 'Новые кандидаты', data: newCandidatesByMonth, backgroundColor: accentColor },
                    { label: 'Приглашены в ХАБ', data: invitedCandidatesByMonth, backgroundColor: '#FFB800' },
                    { label: 'Активированные', data: activatedCandidatesByMonth, backgroundColor: '#00FF88' },
                ]
            };
        } else { // timeRange === 'month'
            const chartDate = new Date(selectedYear, selectedMonth);
            const monthLabel = format(chartDate, 'LLLL yyyy', { locale: ru });
            
            const newCandidatesCount = filteredContacts.length;
            const activatedCount = filteredContacts.filter(isActive).length;
            const invitedCount = filteredContacts.filter(c => isActive(c) || String(c.status).toLowerCase() === 'приглашен в хаб').length;
            
            finalCandidateFlowData = {
                labels: [monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)],
                datasets: [
                    { label: 'Новые кандидаты', data: [newCandidatesCount], backgroundColor: accentColor },
                    { label: 'Приглашены в ХАБ', data: [invitedCount], backgroundColor: '#FFB800' },
                    { label: 'Активированные', data: [activatedCount], backgroundColor: '#00FF88' },
                ]
            };
        }

        return {
            conversionLineData: finalConversionLineData,
            staleCandidatesData: {
                total: staleCandidates.length,
                breakdownTitle,
                chartData: {
                    labels: sortedStale.map(item => item[0]),
                    datasets: [{
                        label: 'Зависшие кандидаты',
                        data: sortedStale.map(item => item[1]),
                        backgroundColor: '#FFB800'
                    }]
                }
            },
            candidateFlowData: finalCandidateFlowData,
        };

    }, [contacts, filteredContacts, cityFilteredContacts, today, selectedCity, timeRange, selectedYear, selectedMonth, accentColor]);


    return (
        <div className="flex-grow p-4 md:p-6 overflow-y-auto custom-scrollbar">
            <h2 className="text-3xl font-bold text-text-primary mb-6">Статистика</h2>
            {/* Filters */}
            <div className="bg-base shadow-neumorphic rounded-2xl p-4 mb-6">
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Год</label>
                        <select value={selectedYear} onChange={handleYearChange} disabled={timeRange === 'all'} className="w-full px-3 py-2 rounded-lg bg-base text-text-primary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset appearance-none disabled:opacity-50 disabled:cursor-not-allowed">
                           {years.map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Месяц</label>
                        <select value={selectedMonth} onChange={handleMonthChange} disabled={timeRange === 'all'} className="w-full px-3 py-2 rounded-lg bg-base text-text-primary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset appearance-none disabled:opacity-50 disabled:cursor-not-allowed">
                           {months.map(m => <option key={m.value} value={m.value}>{m.label.charAt(0).toUpperCase() + m.label.slice(1)}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Город</label>
                        <select value={selectedCity} onChange={e => setSelectedCity(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-base text-text-primary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset appearance-none">
                            <option>Все города</option>
                            {filterOptions.cities.map(c => <option key={c}>{c}</option>)}
                        </select>
                    </div>
                    <NeumorphicButton onClick={handleSetAllTime} variant={timeRange === 'all' ? 'inner' : 'outer'} className="w-full">
                        За все время
                    </NeumorphicButton>
                    <NeumorphicButton onClick={resetFilters} className="w-full">Сбросить</NeumorphicButton>
                </div>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Всего кандидатов {periodTitle}</h3>
                    <p className="text-5xl font-bold text-accent">
                        <AnimatedCounter value={metrics.total} />
                    </p>
                </div>
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Активных {periodTitle}</h3>
                    <p className="text-5xl font-bold text-accent">
                        <AnimatedCounter value={metrics.active} />
                    </p>
                </div>
                 <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Общая конверсия {periodTitle}</h3>
                    <p className="text-5xl font-bold text-accent">
                        <AnimatedCounter value={metrics.overallConversion} formatter={(val) => `${val}%`} />
                    </p>
                </div>
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 text-center">
                    <h3 className="text-text-secondary">Среднее время до активации</h3>
                    <p className="text-5xl font-bold text-accent">
                        <AnimatedCounter value={metrics.averageTimeToActivation} /> <span className="text-3xl">дн.</span>
                    </p>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard 
                    title={`Динамика регистраций ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Динамика регистраций ${periodTitle}`, type: 'line', data: registrationLineData, options: getChartOptions })}
                >
                    <Line options={getChartOptions} data={registrationLineData} />
                </ChartCard>
                <ChartCard 
                    title={`Снимок воронки ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Снимок воронки ${periodTitle}`, type: 'bar', data: funnelSnapshotData, options: {...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }}} })}
                >
                    <Bar options={{...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }}}} data={funnelSnapshotData} />
                </ChartCard>
                <ChartCard 
                    title={`Распределение по городам ${periodTitle} (Топ 5)`}
                    onClick={() => setZoomedChart({ title: `Распределение по городам ${periodTitle} (Топ 5)`, type: 'doughnut', data: cityDoughnutData, options: {...getChartOptions, cutout: '70%'} })}
                >
                     <Doughnut options={{...getChartOptions, cutout: '70%'}} data={cityDoughnutData} />
                </ChartCard>
                <ChartCard 
                    title={`Распределение по вакансиям ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Распределение по вакансиям ${periodTitle}`, type: 'bar', data: vacancyBarData, options: {...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }}} })}
                >
                    <Bar options={{...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }}}} data={vacancyBarData} />
                </ChartCard>
                <ChartCard 
                    title={`Воронка конверсии ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Воронка конверсии ${periodTitle}`, type: 'bar', data: funnelChartData, options: {...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }}} })}
                >
                    <Bar options={{...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }}}} data={funnelChartData} />
                </ChartCard>
                <div 
                    className="bg-base rounded-2xl shadow-neumorphic p-4 md:p-6 h-96 flex flex-col cursor-pointer hover:bg-shadow-dark transition-colors duration-300"
                    onClick={() => setZoomedChart({ title: `Эффективность ${periodTitle}`, type: effectivenessTab === 'city' ? 'table-city' : 'table-vacancy', data: effectivenessTab === 'city' ? cityEffectiveness : vacancyEffectiveness, options: {} })}
                >
                    <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                        <h3 className="text-lg font-bold text-text-primary">Эффективность {periodTitle}</h3>
                        <div className="flex gap-2 p-1 bg-base shadow-neumorphic-inset rounded-lg" onClick={e => e.stopPropagation()}>
                            <button onClick={() => setEffectivenessTab('city')} className={`focus:outline-none px-3 py-1 rounded-md text-sm transition-all duration-200 ${effectivenessTab === 'city' ? 'shadow-neumorphic-sm text-accent' : 'text-text-secondary'}`}>По городам</button>
                            <button onClick={() => setEffectivenessTab('vacancy')} className={`focus:outline-none px-3 py-1 rounded-md text-sm transition-all duration-200 ${effectivenessTab === 'vacancy' ? 'shadow-neumorphic-sm text-accent' : 'text-text-secondary'}`}>По вакансиям</button>
                        </div>
                    </div>
                    <div className="flex-grow relative overflow-hidden">
                        {effectivenessTab === 'city' ? (
                            <ConversionTable data={cityEffectiveness} title="Город" />
                        ) : (
                            <ConversionTable data={vacancyEffectiveness} title="Вакансия" />
                        )}
                    </div>
                </div>

                {/* Previously New Panels */}
                 <ChartCard 
                    title={`Динамика конверсии ${periodTitle}${selectedCity !== 'Все города' ? ` (${selectedCity})` : ''}`}
                    onClick={() => setZoomedChart({ title: `Динамика конверсии ${periodTitle}${selectedCity !== 'Все города' ? ` (${selectedCity})` : ''}`, type: 'line', data: conversionLineData, options: {...getChartOptions, scales: {...getChartOptions.scales, y: {...getChartOptions.scales.y, ticks: {...getChartOptions.scales.y.ticks, callback: (value: any) => `${value}%`}}}} })}
                 >
                    <Line options={{...getChartOptions, scales: {...getChartOptions.scales, y: {...getChartOptions.scales.y, ticks: {...getChartOptions.scales.y.ticks, callback: (value: any) => `${value}%`}}}}} data={conversionLineData} />
                </ChartCard>
                <ChartCard
                    title={`Анализ "зависших" кандидатов ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Анализ "зависших" кандидатов ${periodTitle}`, type: 'bar', data: staleCandidatesData.chartData, options: {...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }, title: { display: true, text: `Разбивка ${staleCandidatesData.breakdownTitle}`, color: getChartOptions.plugins.legend.labels.color }}} })}
                >
                    <div className="flex justify-between items-center mb-4 flex-wrap gap-2 absolute top-0 left-0 right-0 px-2">
                         <h3 className="text-lg font-bold text-text-primary text-center sr-only">Анализ "зависших" кандидатов</h3>
                         <div className="text-center">
                            <span className="text-text-secondary text-sm">Всего: </span>
                            <span className="text-2xl font-bold text-warning">
                                <AnimatedCounter value={staleCandidatesData.total} />
                            </span>
                         </div>
                    </div>
                    <Bar options={{...getChartOptions, indexAxis: 'y' as const, plugins: { legend: { display: false }, title: { display: true, text: `Разбивка ${staleCandidatesData.breakdownTitle}`, color: getChartOptions.plugins.legend.labels.color }}}} data={staleCandidatesData.chartData} />
                </ChartCard>
                
                {/* New Panels from this request */}
                <ChartCard 
                    title={`Анализ потока кандидатов ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Анализ потока кандидатов ${periodTitle}`, type: 'bar', data: candidateFlowData, options: {...getChartOptions, scales: { x: { stacked: false }, y: { stacked: false } }} })}
                >
                    <Bar options={{...getChartOptions, scales: { x: { stacked: false }, y: { stacked: false } }}} data={candidateFlowData} />
                </ChartCard>
                <ChartCard 
                    title={`Распределение по статусам ${periodTitle}`}
                    onClick={() => setZoomedChart({ title: `Распределение по статусам ${periodTitle}`, type: 'doughnut', data: statusDoughnutData, options: {...getChartOptions, cutout: '70%'} })}
                >
                    <Doughnut options={{...getChartOptions, cutout: '70%'}} data={statusDoughnutData} />
                </ChartCard>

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
                    {zoomedChart?.type === 'table-city' && <ConversionTable data={zoomedChart.data} title="Город" />}
                    {zoomedChart?.type === 'table-vacancy' && <ConversionTable data={zoomedChart.data} title="Вакансия" />}
                </div>
            </Modal>
        </div>
    );
};

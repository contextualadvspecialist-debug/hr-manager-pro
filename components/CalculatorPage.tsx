
import React, { useState, useMemo, useRef } from 'react';
import { NeumorphicButton } from './NeumorphicButton';
import { DownloadIcon, CalculatorIcon, PrinterIcon, SparklesIcon, UserIcon, SmartphoneIcon, CreditCardIcon, PlaneIcon, CarIcon, FileIcon, TelegramIcon, MapPinIcon, RubleIcon, ChevronRightIcon, CheckCircleIcon } from './icons';
import { 
    Chart as ChartJS, 
    CategoryScale, 
    LinearScale, 
    BarElement, 
    Title, 
    Tooltip, 
    Legend, 
    PointElement, 
    LineElement, 
    Filler, 
    ArcElement, 
    ScriptableContext 
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { AnimatedCounter } from './AnimatedCounter';
import { hexToRgba } from '../utils/color';
import { format, addWeeks } from 'date-fns';
import { ru } from 'date-fns/locale/ru';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    PointElement,
    LineElement,
    Filler,
    ArcElement
);

interface Rate {
    min: number;
    max: number;
}

interface Tier {
    name: string;
    type: 'moscow' | 'spb' | 'million' | 'region'; // Added type for bonus logic
    cities: string[];
    rates: {
        foot: Rate;
        bike: Rate;
        auto: Rate;
    };
}

const TARIFF_DATA: Tier[] = [
    {
        name: "МОСКОВСКИЙ РЕГИОН (Tier 1)",
        type: 'moscow',
        cities: ["Москва", "Балашиха", "Химки", "Подольск", "Королёв", "Мытищи", "Люберцы", "Красногорск", "Электросталь", "Коломна", "Одинцово", "Домодедово", "Серпухов", "Щёлково", "Орехово-Зуево", "Раменское", "Долгопрудный", "Жуковский", "Пушкино", "Реутов", "Ногинск", "Сергиев Посад", "Воскресенск", "Лобня", "Клин", "Ивантеевка", "Видное", "Фрязино", "Лыткарино", "Дзержинск", "Солнечногорск", "Истра", "Ступино", "Павловский Посад", "Наро-Фоминск", "Дубна", "Егорьевск", "Чехов", "Дмитров", "Троицк", "Щербинка", "Котельники", "Бронницы", "Зеленоград"],
        rates: {
            foot: { min: 350, max: 550 },
            bike: { min: 400, max: 650 },
            auto: { min: 650, max: 900 }
        }
    },
    {
        name: "САНКТ-ПЕТЕРБУРГ И ЛО (Tier 1.5)",
        type: 'spb',
        cities: ["Санкт-Петербург", "Гатчина", "Выборг", "Всеволожск", "Сосновый Бор", "Мурино", "Кудрово", "Пушкин", "Колпино", "Кингисепп"],
        rates: {
            foot: { min: 300, max: 450 },
            bike: { min: 350, max: 550 },
            auto: { min: 550, max: 800 }
        }
    },
    {
        name: "КРУПНЫЕ ГОРОДА И КУРОРТЫ (ЗИМА)",
        type: 'million',
        cities: ["Новосибирск", "Екатеринбург", "Казань", "Нижний Новгород", "Челябинск", "Самара", "Омск", "Ростов-на-Дону", "Уфа", "Красноярск", "Воронеж", "Пермь", "Волгоград", "Краснодар", "Тюмень", "Сочи", "Адлер"],
        rates: {
            foot: { min: 280, max: 400 },
            bike: { min: 320, max: 480 },
            auto: { min: 450, max: 650 }
        }
    },
    {
        name: "СЕВЕР И ДАЛЬНИЙ ВОСТОК",
        type: 'million', // Treat as million/high tier for bonuses
        cities: ["Мурманск", "Сургут", "Архангельск", "Нижневартовск", "Якутск", "Сыктывкар", "Новый Уренгой", "Ханты-Мансийск", "Северодвинск", "Петрозаводск", "Владивосток", "Хабаровск", "Благовещенск", "Уссурийск"],
        rates: {
            foot: { min: 350, max: 500 },
            bike: { min: 400, max: 600 },
            auto: { min: 600, max: 850 }
        }
    },
    {
        name: "РЕГИОНАЛЬНЫЕ ЦЕНТРЫ (Стандарт)",
        type: 'million', // Many here are almost millionaires, keeping mid-tier
        cities: ["Саратов", "Тольятти", "Ижевск", "Барнаул", "Ульяновск", "Иркутск", "Ярославль", "Махачкала", "Томск", "Оренбург", "Кемерово", "Новокузнецк", "Рязань", "Набережные Челны", "Астрахань", "Пенза", "Киров", "Липецк", "Чебоксары", "Тула", "Калининград", "Курск", "Ставрополь", "Тверь", "Магнитогорск", "Брянск", "Иваново", "Белгород", "Владимир", "Нижний Тагил", "Калуга", "Смоленск", "Волжский", "Курган", "Орел", "Саранск", "Вологда", "Владикавказ", "Череповец", "Тамбов", "Кострома", "Йошкар-Ола", "Стерлитамак", "Новороссийск", "Таганрог", "Нижнекамск"],
        rates: {
            foot: { min: 220, max: 320 },
            bike: { min: 260, max: 380 },
            auto: { min: 350, max: 500 }
        }
    },
    {
        name: "МАЛЫЕ ГОРОДА",
        type: 'region',
        cities: ["Шахты", "Новомосковск", "Ессентуки", "Кисловодск", "Новочеркасск", "Балаково", "Обнинск", "Бердск", "Старый Оскол", "Батайск", "Елабуга", "Пятигорск", "Абакан", "Нальчик", "Тобольск", "Майкоп", "Армавир", "Нефтекамск", "Анапа", "Геленджик", "Камышин"],
        rates: {
            foot: { min: 180, max: 280 },
            bike: { min: 220, max: 320 },
            auto: { min: 300, max: 450 }
        }
    }
];

// Bonus Configurations based on Region Type
const BONUS_CONFIG = {
    moscow: {
        newcomerAmount: 15000,
        referralAmount: 20000, // Conservative average for "up to 40-50k" split
        newcomerGoal: 110, // 100-120 orders
    },
    spb: {
        newcomerAmount: 12000,
        referralAmount: 10000,
        newcomerGoal: 90, // 80-100 orders
    },
    million: {
        newcomerAmount: 8000,
        referralAmount: 5000,
        newcomerGoal: 70, // 60-80 orders
    },
    region: {
        newcomerAmount: 4000,
        referralAmount: 3000,
        newcomerGoal: 40, // 30-50 orders
    }
};

const REG_URL = "https://reg.eda.yandex.ru/?advertisement_campaign=forms_for_agents&user_invite_code=66f6bb6c555945e4bbbdda4f7042e348&utm_content=blank";

// Helper for declining cities (Nominative -> Prepositional "in where?")
const declineCity = (city: string): string => {
    if (!city) return 'вашем городе';
    const lower = city.trim().toLowerCase();
    
    // Exception map for common Russian cities + tricky cases
    const exceptions: Record<string, string> = {
        'москва': 'Москве', 'санкт-петербург': 'Санкт-Петербурге', 'екатеринбург': 'Екатеринбурге',
        'казань': 'Казани', 'нижний новгород': 'Нижнем Новгороде', 'челябинск': 'Челябинске',
        'самара': 'Самаре', 'омск': 'Омске', 'ростов-на-дону': 'Ростове-на-Дону', 'уфа': 'Уфе',
        'красноярск': 'Красноярске', 'воронеж': 'Воронеже', 'пермь': 'Перми', 'волгоград': 'Волгограде',
        'краснодар': 'Краснодаре', 'саратов': 'Саратове', 'тюмень': 'Тюмени', 'тольятти': 'Тольятти',
        'ижевск': 'Ижевске', 'барнаул': 'Барнауле', 'ульяновск': 'Ульяновске', 'иркутск': 'Иркутске',
        'хабаровск': 'Хабаровске', 'махачкала': 'Махачкале', 'владивосток': 'Владивостоке',
        'ярославль': 'Ярославле', 'оренбург': 'Оренбурге', 'томск': 'Томске', 'кемерово': 'Кемерово',
        'новокузнецк': 'Новокузнецке', 'рязань': 'Рязани', 'астрахань': 'Астрахани',
        'набережные челны': 'Набережных Челнах', 'пенза': 'Пензе', 'киров': 'Кирове',
        'липецк': 'Липецке', 'чебоксары': 'Чебоксарах', 'балашиха': 'Балашихе',
        'калининград': 'Калининграде', 'тула': 'Туле', 'курск': 'Курске', 'сочи': 'Сочи',
        'тверь': 'Твери', 'магнитогорск': 'Магнитогорске', 'брянск': 'Брянске', 'иваново': 'Иванове',
        'московская область': 'Московской области', 'ленинградская область': 'Ленинградской области',
        'видное': 'Видном', 'долгопрудный': 'Долгопрудном', 'домодедово': 'Домодедово',
        'волжский': 'Волжском', 'железнодорожный': 'Железнодорожном', 'жуковский': 'Жуковском', 'зеленоград': 'Зеленограде',
        'ивантеевка': 'Ивантеевке', 'королёв': 'Королёве', 'коммунарка': 'Коммунарке',
        'красногорск': 'Красногорске', 'лобня': 'Лобне', 'люберцы': 'Люберцах',
        'мытищи': 'Мытищах', 'одинцово': 'Одинцово', 'подольск': 'Подольске',
        'путилково': 'Путилково', 'пушкино': 'Пушкино', 'раменское': 'Раменском',
        'рассказовка': 'Рассказовке', 'реутов': 'Реутове', 'троицк': 'Троицке',
        'химки': 'Химках', 'щербинка': 'Щербинке', 'щёлково': 'Щёлково',
        'электросталь': 'Электростали', 'южное бутово': 'Южном Бутово'
    };

    if (exceptions[lower]) return exceptions[lower];
    if (/[ая]$/.test(lower)) return city.slice(0, -1) + 'е';
    if (/ь$/.test(lower)) return city.slice(0, -1) + 'е';
    // -ский/-жский/-цкий/-зский → -ском (Волжский→Волжском)
    if (/[сжцз]кий$/.test(lower)) return city.slice(0, -3) + 'ком';
    if (/ый$/.test(lower)) return city.slice(0, -2) + 'ом';
    if (/ний$/.test(lower)) return city.slice(0, -3) + 'нем';
    if (/ий$/.test(lower)) return city.slice(0, -2) + 'ем';
    if (/[оеиу]$/.test(lower)) return city;
    return city + 'е';
};

const getGenitiveVacancy = (type: 'foot' | 'bike' | 'auto'): string => {
    switch (type) {
        case 'foot': return 'пешего курьера';
        case 'bike': return 'велокурьера';
        case 'auto': return 'автокурьера';
        default: return 'курьера';
    }
};

const MARKET_SALARIES = [
    { label: 'Кассир', sub: 'Магнит/5-ка', amount: 60000 },
    { label: 'Офис-менеджер', sub: 'Администратор', amount: 75000 },
    { label: 'SMM/Junior', sub: 'Без опыта', amount: 60000 },
];

export const CalculatorPage: React.FC = () => {
    const [selectedCity, setSelectedCity] = useState("Москва");
    const [transportType, setTransportType] = useState<'foot' | 'bike' | 'auto'>('foot');
    const [hoursPerShift, setHoursPerShift] = useState(8);
    const [shiftsPerWeek, setShiftsPerWeek] = useState(5);
    
    // New Reality/Efficiency State
    const [deductTax, setDeductTax] = useState(false);
    const [deductExpenses, setDeductExpenses] = useState(false);
    const [isRented, setIsRented] = useState(false);
    
    // Bonus State
    const [includeNewcomerBonus, setIncludeNewcomerBonus] = useState(false);
    const [friendsCount, setFriendsCount] = useState(0);

    const [isExporting, setIsExporting] = useState(false);
    
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const currentTier = useMemo(() => {
        return TARIFF_DATA.find(t => t.cities.includes(selectedCity)) || TARIFF_DATA[0];
    }, [selectedCity]);

    const currentRate = useMemo(() => {
        return currentTier.rates[transportType];
    }, [currentTier, transportType]);

    // Current Bonus Config based on city tier
    const currentBonusConfig = useMemo(() => {
        return BONUS_CONFIG[currentTier.type] || BONUS_CONFIG.region;
    }, [currentTier]);

    // Financial & Efficiency Calculations
    const calculations = useMemo(() => {
        // 1. Base Gross Income
        const grossDailyMin = currentRate.min * hoursPerShift;
        const grossDailyMax = currentRate.max * hoursPerShift;
        const grossWeeklyMax = grossDailyMax * shiftsPerWeek;
        const grossMonthlyBase = grossWeeklyMax * 4.2;

        // 2. Efficiency Metrics & Orders
        let ordersPerHour = 2.0;
        let distPerOrder = 1.8;
        if (transportType === 'bike') { ordersPerHour = 2.75; distPerOrder = 3.5; }
        if (transportType === 'auto') { ordersPerHour = 3.5; distPerOrder = 7.0; }
        
        const ordersPerShift = Math.round(ordersPerHour * hoursPerShift);
        const ordersPerWeek = ordersPerShift * shiftsPerWeek;
        const projectedOrdersMonth = Math.round(ordersPerWeek * 4.2);
        const kmPerShift = Math.round(ordersPerShift * distPerOrder);
        const kmPerWeek = Math.round(kmPerShift * shiftsPerWeek);

        // 3. Bonuses Calculation
        let newcomerBonus = 0;
        if (includeNewcomerBonus) {
            if (projectedOrdersMonth >= currentBonusConfig.newcomerGoal) {
                newcomerBonus = currentBonusConfig.newcomerAmount;
            } else {
                if (projectedOrdersMonth >= currentBonusConfig.newcomerGoal / 2) {
                    newcomerBonus = currentBonusConfig.newcomerAmount / 2;
                }
            }
        }

        const referralBonus = friendsCount * currentBonusConfig.referralAmount;
        const totalBonuses = newcomerBonus + referralBonus;

        // 4. Total Gross
        const grossMonthlyTotal = grossMonthlyBase + totalBonuses;

        // 5. Deductions
        const taxRate = deductTax ? 0.06 : 0;
        let expenseRate = 0;
        if (deductExpenses) {
            if (transportType === 'auto') expenseRate = 0.20;
            else if (transportType === 'bike') expenseRate = isRented ? 0.25 : 0.05;
        }

        const taxAmount = Math.round(grossMonthlyTotal * taxRate);
        const expenseAmount = Math.round(grossMonthlyBase * expenseRate);
        const totalDeductions = taxAmount + expenseAmount;

        // 6. Net Income
        const multiplier = 1 - (taxRate + expenseRate);
        
        const netDailyMin = grossDailyMin * multiplier;
        const netDailyMax = grossDailyMax * multiplier;
        const netWeeklyMax = grossWeeklyMax * multiplier + (totalBonuses / 4.2); 
        const netMonthlyTotal = grossMonthlyTotal - totalDeductions;
        const netQuarterly = netMonthlyTotal * 3;

        // 7. Hourly Rate (Effective)
        const totalHours = hoursPerShift * shiftsPerWeek * 4.2;
        const realHourlyRate = netMonthlyTotal / totalHours;

        // 8. Goal Calculations (Removed)
        
        // 9. Breakdown for "Anatomy" Chart
        
        let split = { base: 0.4, dist: 0.2, demand: 0.3, tips: 0.1 };
        if (transportType === 'bike') split = { base: 0.3, dist: 0.35, demand: 0.25, tips: 0.1 };
        if (transportType === 'auto') split = { base: 0.25, dist: 0.45, demand: 0.2, tips: 0.1 };

        // We use netMonthlyTotal (without bonuses) to calculate these base components
        // But we add bonuses separately
        const baseIncomeForSplit = netMonthlyTotal - (totalBonuses * (1 - taxRate)); // Remove net bonuses
        
        const breakdown = {
            base: Math.round(baseIncomeForSplit * split.base), // Actions (Arrival/Handover)
            distance: Math.round(baseIncomeForSplit * split.dist), // Km
            demand: Math.round(baseIncomeForSplit * split.demand), // Coefficients
            tips: Math.round(baseIncomeForSplit * split.tips), // Tips
            bonuses: Math.round(totalBonuses * (1 - taxRate)) // Net Bonuses
        };

        return { 
            grossDailyMax,
            netDailyMin, netDailyMax, 
            netWeeklyMax, 
            netMonthlyMax: netMonthlyTotal,
            netQuarterly,
            grossMonthlyBase,
            totalBonuses,
            newcomerBonus,
            referralBonus,
            realHourlyRate,
            projectedOrdersMonth,
            workload: {
                ordersPerShift,
                ordersPerWeek,
                kmPerShift,
                kmPerWeek
            },
            deductions: {
                tax: taxAmount,
                expenses: expenseAmount
            },
            breakdown
        };
    }, [currentRate, hoursPerShift, shiftsPerWeek, deductTax, deductExpenses, transportType, isRented, includeNewcomerBonus, friendsCount, currentBonusConfig]);

    const sortedCities = useMemo(() => {
        const allCities = TARIFF_DATA.flatMap(t => t.cities);
        return allCities.sort((a, b) => a.localeCompare(b));
    }, []);

    const createFillGradient = (context: ScriptableContext<'line'>, color: string) => {
        const ctx = context.chart.ctx;
        const gradient = ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, hexToRgba(color, 0.4));
        gradient.addColorStop(1, hexToRgba(color, 0));
        return gradient;
    };

    // Chart 1: Income Forecast vs Hours (Monthly)
    const hoursChartData = useMemo(() => {
        const labels = Array.from({length: 9}, (_, i) => i + 4); 
        const monthlyMultiplier = shiftsPerWeek * 4.2;
        
        const taxRate = deductTax ? 0.06 : 0;
        let expenseRate = 0;
        if (deductExpenses) {
            if (transportType === 'auto') expenseRate = 0.20;
            else if (transportType === 'bike') expenseRate = isRented ? 0.25 : 0.05;
        }
        const multiplier = 1 - (taxRate + expenseRate);

        const netBonuses = calculations.totalBonuses * (1 - taxRate);

        const dataMin = labels.map(h => Math.round((h * currentRate.min * monthlyMultiplier * multiplier) + netBonuses));
        const dataMax = labels.map(h => Math.round((h * currentRate.max * monthlyMultiplier * multiplier) + netBonuses));

        const pointRadii = labels.map(h => h === hoursPerShift ? 6 : 2);

        return {
            labels: labels.map(h => `${h}ч`),
            datasets: [
                {
                    label: `Макс.`,
                    data: dataMax,
                    borderColor: '#4ECDC4',
                    backgroundColor: (context: ScriptableContext<'line'>) => createFillGradient(context, '#4ECDC4'),
                    fill: true,
                    tension: 0.4,
                    pointRadius: pointRadii,
                    pointBackgroundColor: '#fff',
                },
                {
                    label: `Мин.`,
                    data: dataMin,
                    borderColor: '#FFAB00',
                    backgroundColor: (context: ScriptableContext<'line'>) => createFillGradient(context, '#FFAB00'),
                    fill: true,
                    tension: 0.4,
                    pointRadius: pointRadii,
                    pointBackgroundColor: '#fff',
                }
            ]
        };
    }, [currentRate, shiftsPerWeek, hoursPerShift, deductTax, deductExpenses, transportType, isRented, calculations.totalBonuses]);

    // Updated Composition Chart - Anatomy of Income
    const compositionData = useMemo(() => {
        const b = calculations.breakdown;
        return {
            labels: ['Действия (База)', 'Расстояние (КМ)', 'Спрос (Coeff)', 'Бонусы', 'Чаевые'],
            datasets: [
                {
                    data: [b.base, b.distance, b.demand, b.bonuses, b.tips],
                    backgroundColor: ['#4ECDC4', '#2E86DE', '#A066FF', '#FFAB00', '#FF6B6B'],
                    borderWidth: 0,
                }
            ]
        };
    }, [calculations.breakdown]);
    
    const ordersData = useMemo(() => ({
        labels: ['За смену', 'За неделю'],
        datasets: [{
            label: 'Заказы',
            data: [calculations.workload.ordersPerShift, calculations.workload.ordersPerWeek],
            backgroundColor: '#4ECDC4',
            barPercentage: 0.6
        }]
    }), [calculations.workload]);

    const distanceData = useMemo(() => ({
        labels: ['За смену', 'За неделю'],
        datasets: [{
            label: 'Километры',
            data: [calculations.workload.kmPerShift, calculations.workload.kmPerWeek],
            backgroundColor: '#A066FF',
            barPercentage: 0.6
        }]
    }), [calculations.workload]);

    const paperChartOptions = useMemo(() => {
        const textColor = '#4a5568';
        const gridColor = '#e2e8f0';
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { 
                    position: 'bottom' as const,
                    labels: { usePointStyle: true, pointStyle: 'circle', padding: 10, font: { size: 9, family: 'Arial' }, color: textColor }
                },
                tooltip: { enabled: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: gridColor },
                    ticks: { font: { size: 8, family: 'Arial' }, color: textColor, callback: (value: any) => value >= 1000 ? `${value/1000}к` : value }
                },
                x: { grid: { display: false }, ticks: { font: { size: 9, family: 'Arial' }, color: textColor } }
            },
            animation: { duration: 0 }
        };
    }, []);
    
    const barOptions = useMemo(() => ({
        ...paperChartOptions,
        plugins: { ...paperChartOptions.plugins, legend: { display: false } },
        scales: { ...paperChartOptions.scales, y: { ...paperChartOptions.scales.y, ticks: { font: { size: 8, family: 'Arial' }, color: '#4a5568' } } }
    }), [paperChartOptions]);

    const doughnutOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
            legend: {
                position: 'right' as const,
                labels: { usePointStyle: true, boxWidth: 8, font: { size: 9, family: 'Arial' }, color: '#4a5568', padding: 8 }
            },
            tooltip: { enabled: false }
        },
        scales: { x: { display: false }, y: { display: false } },
        animation: { duration: 0 }
    }), []);

    const handleExportPDF = async () => {
        const page1Id = 'calculator-page-1';
        const page2Id = 'calculator-page-2';
        const ctaLinkId = 'cta-button-link';

        if (!document.getElementById(page1Id) || !document.getElementById(page2Id)) return;
        setIsExporting(true);

        try {
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
            
            // Standard A4 dimensions
            const pdfWidth = 210;
            const pdfHeight = 297;

            // Helper to capture DOM element securely
            // Strategy: Clone the element, remove constraints, append to body (off-screen), capture, remove.
            const captureAndAdd = async (elementId: string, isFirst: boolean) => {
                const original = document.getElementById(elementId);
                if (!original) return;

                // 1. Clone the node
                const clone = original.cloneNode(true) as HTMLElement;

                // 2. Fix Canvases (Chart.js) - Copy bitmap data manually
                const originalCanvases = original.querySelectorAll('canvas');
                const cloneCanvases = clone.querySelectorAll('canvas');

                originalCanvases.forEach((origCanvas, index) => {
                    const cloneCanvas = cloneCanvases[index];
                    if (cloneCanvas) {
                        const ctx = cloneCanvas.getContext('2d');
                        if (ctx) {
                            // Match dimensions
                            cloneCanvas.width = origCanvas.width;
                            cloneCanvas.height = origCanvas.height;
                            // Copy content
                            ctx.drawImage(origCanvas, 0, 0);
                        }
                    }
                });

                // 3. Setup Ghost Container
                clone.style.position = 'fixed';
                clone.style.top = '0';
                clone.style.left = '-10000px'; // Render way off-screen
                
                // Force fixed A4 dimensions in pixels (approx 96 DPI, but capture scales up)
                // 210mm ~= 794px, 297mm ~= 1123px
                clone.style.width = '210mm'; 
                clone.style.minHeight = '297mm';
                clone.style.height = 'auto'; // Allow growing if content is huge, but we constrain via PDF add
                clone.style.zIndex = '-1000';
                clone.style.overflow = 'visible'; 
                clone.classList.add('bg-white');

                document.body.appendChild(clone);

                try {
                    // Capture full scroll height to ensure no cropping
                    const fullHeight = clone.scrollHeight;
                    const fullWidth = clone.scrollWidth;

                    // 4. Capture using html2canvas
                    const cvs = await html2canvas(clone, {
                        scale: 2, // 2x scale for retina-like sharpness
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

                    const imgData = cvs.toDataURL('image/jpeg', 0.95);

                    if (!isFirst) pdf.addPage();
                    // Force the image to fit exactly on A4 page
                    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);

                    return { width: cvs.width, height: cvs.height, domElement: clone };

                } finally {
                    // 5. Cleanup
                    document.body.removeChild(clone);
                }
            };

            await captureAndAdd(page1Id, true);
            await captureAndAdd(page2Id, false);

            // Calculate Link Position for Page 2
            const originalPage2 = document.getElementById(page2Id);
            const originalLink = document.getElementById(ctaLinkId);

            if (originalPage2 && originalLink) {
                const pageRect = originalPage2.getBoundingClientRect();
                const linkRect = originalLink.getBoundingClientRect();

                // Calculate relative position within the page element
                const relX = linkRect.left - pageRect.left;
                const relY = linkRect.top - pageRect.top;

                // Scale factor: PDF Width (mm) / DOM Width (px)
                const scale = pdfWidth / originalPage2.offsetWidth;

                const x = relX * scale;
                const y = relY * scale;
                const w = linkRect.width * scale;
                const h = linkRect.height * scale;

                pdf.link(x, y, w, h, { url: REG_URL });
            }

            const vacancyGenitive = getGenitiveVacancy(transportType);
            const cityPrepositional = declineCity(selectedCity);
            pdf.save(`Расчет дохода для ${vacancyGenitive} в ${cityPrepositional}.pdf`);
        } catch (error) {
            console.error('Export failed:', error);
            alert('Ошибка при экспорте PDF');
        } finally {
            setIsExporting(false);
        }
    };

    // Calculate Market Comparison Stats
    const marketComparisonStats = useMemo(() => {
        const courierIncome = Math.round(calculations.netMonthlyMax);
        const averageMarket = MARKET_SALARIES.reduce((sum, item) => sum + item.amount, 0) / MARKET_SALARIES.length;
        const multiplier = (courierIncome / averageMarket).toFixed(1);
        
        // Dynamic Max Value for Bar Scaling
        const allAmounts = [...MARKET_SALARIES.map(i => i.amount), courierIncome];
        const maxVal = Math.max(...allAmounts) * 1.15; // 15% buffer

        return {
            courierIncome,
            multiplier,
            items: MARKET_SALARIES.map(item => ({
                ...item,
                heightPercent: (item.amount / maxVal) * 100
            })),
            courierHeightPercent: (courierIncome / maxVal) * 100
        };
    }, [calculations.netMonthlyMax]);

    return (
        <main className="flex-grow w-full flex items-start gap-4 h-full overflow-hidden">
            {/* Sidebar Controls */}
            <aside className="w-72 flex-shrink-0 flex flex-col h-[calc(100%-2rem)] my-4 ml-4 overflow-y-auto custom-scrollbar bg-base p-6 shadow-neumorphic rounded-2xl">
                <h2 className="text-xl font-bold text-text-primary mb-4">Параметры</h2>
                
                <div className="space-y-6">
                    {/* ... (City, Transport, Hours, Shifts - same as before) ... */}
                    <div>
                        <label className="block text-xs font-bold text-text-secondary mb-1.5 uppercase">Город</label>
                        <select value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-base text-text-primary shadow-neumorphic-inset appearance-none focus:outline-none focus:ring-2 focus:ring-accent text-sm">
                            {sortedCities.map(city => <option key={city} value={city}>{city}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-text-secondary mb-1.5 uppercase">Транспорт</label>
                        <div className="flex bg-base shadow-neumorphic-inset rounded-xl p-1">
                            {(['foot', 'bike', 'auto'] as const).map(t => (
                                <button key={t} onClick={() => setTransportType(t)} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-200 ${transportType === t ? 'bg-base shadow-neumorphic text-accent' : 'text-text-secondary hover:text-text-primary'}`}>
                                    {t === 'foot' ? 'Пеший' : t === 'bike' ? 'Вело' : 'Авто'}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-text-secondary mb-1.5 flex justify-between uppercase"><span>Слот (часов)</span><span className="text-accent">{hoursPerShift} ч</span></label>
                        <input type="range" min="4" max="12" step="1" value={hoursPerShift} onChange={(e) => setHoursPerShift(parseInt(e.target.value))} className="w-full h-1.5 bg-base rounded-lg appearance-none cursor-pointer shadow-neumorphic-inset accent-accent" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-text-secondary mb-1.5 flex justify-between uppercase"><span>Дней в неделю</span><span className="text-accent">{shiftsPerWeek}</span></label>
                        <input type="range" min="1" max="7" step="1" value={shiftsPerWeek} onChange={(e) => setShiftsPerWeek(parseInt(e.target.value))} className="w-full h-1.5 bg-base rounded-lg appearance-none cursor-pointer shadow-neumorphic-inset accent-accent" />
                    </div>

                    {/* NEW: Bonuses Section */}
                    <div className="pt-4 border-t border-border-color">
                        <h3 className="text-xs font-bold text-text-primary mb-3 flex items-center gap-2 uppercase">
                            <SparklesIcon size={14} className="text-accent"/> Бонусы и Акции
                        </h3>
                        <div className="flex flex-col gap-4">
                            <label className="flex items-center justify-between cursor-pointer group">
                                <div className="flex flex-col">
                                    <span className="text-xs font-bold text-text-primary">Бонус новичка</span>
                                    <span className="text-[10px] text-text-secondary">до {currentBonusConfig.newcomerAmount.toLocaleString()}₽ (за {currentBonusConfig.newcomerGoal} зак.)</span>
                                </div>
                                <div className="relative">
                                    <input type="checkbox" className="sr-only peer" checked={includeNewcomerBonus} onChange={e => setIncludeNewcomerBonus(e.target.checked)} />
                                    <div className="w-8 h-4 bg-base shadow-neumorphic-inset rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-text-secondary after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:bg-accent"></div>
                                </div>
                            </label>
                            
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs font-bold text-text-primary flex items-center gap-1">
                                        <UserIcon size={12} /> Приведи друга
                                    </span>
                                    <span className="text-[10px] text-accent font-bold">+{friendsCount} чел.</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0" 
                                    max="5" 
                                    step="1" 
                                    value={friendsCount} 
                                    onChange={(e) => setFriendsCount(parseInt(e.target.value))}
                                    className="w-full h-1.5 bg-base rounded-lg appearance-none cursor-pointer shadow-neumorphic-inset accent-accent"
                                />
                                <div className="flex justify-between text-[8px] text-text-secondary">
                                    <span>0</span>
                                    <span>~{currentBonusConfig.referralAmount.toLocaleString()}₽/друг</span>
                                    <span>5</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Reality Check */}
                    <div className="pt-4 border-t border-border-color">
                        <h3 className="text-xs font-bold text-text-primary mb-3 flex items-center gap-2 uppercase">Чистый доход</h3>
                        <div className="flex flex-col gap-3">
                            <label className="flex items-center justify-between cursor-pointer group">
                                <span className="text-xs text-text-secondary">Налог (6%)</span>
                                <div className="relative">
                                    <input type="checkbox" className="sr-only peer" checked={deductTax} onChange={e => setDeductTax(e.target.checked)} />
                                    <div className="w-8 h-4 bg-base shadow-neumorphic-inset rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-text-secondary after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:bg-success"></div>
                                </div>
                            </label>
                            <label className={`flex items-center justify-between cursor-pointer group ${transportType === 'foot' ? 'opacity-50 pointer-events-none' : ''}`}>
                                <span className="text-xs text-text-secondary">Расходы {transportType === 'auto' ? '(~20%)' : transportType === 'bike' ? (isRented ? '(~25%)' : '(~5%)') : ''}</span>
                                <div className="relative">
                                    <input type="checkbox" className="sr-only peer" checked={deductExpenses} onChange={e => setDeductExpenses(e.target.checked)} disabled={transportType === 'foot'} />
                                    <div className="w-8 h-4 bg-base shadow-neumorphic-inset rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-text-secondary after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:bg-warning"></div>
                                </div>
                            </label>
                            {transportType === 'bike' && deductExpenses && (
                                <label className="flex items-center justify-between cursor-pointer group pl-2 border-l-2 border-border-color/50 transition-all duration-300">
                                    <span className="text-[10px] text-text-secondary">Аренда устройства</span>
                                    <div className="relative">
                                        <input type="checkbox" className="sr-only peer" checked={isRented} onChange={e => setIsRented(e.target.checked)} />
                                        <div className="w-6 h-3 bg-base shadow-neumorphic-inset rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[1px] after:left-[1px] after:bg-text-secondary after:rounded-full after:h-2.5 after:w-2.5 after:transition-all peer-checked:after:bg-accent"></div>
                                    </div>
                                </label>
                            )}
                        </div>
                    </div>

                    <div className="mt-auto pt-4 border-t border-border-color">
                        <NeumorphicButton onClick={handleExportPDF} disabled={isExporting} className="w-full flex justify-center gap-2 font-bold !text-accent !text-sm !py-2">
                            {isExporting ? <span className="animate-spin"><PrinterIcon size={16} /></span> : <DownloadIcon size={16} />}
                            {isExporting ? 'Сохранение...' : 'Скачать PDF'}
                        </NeumorphicButton>
                    </div>
                </div>
            </aside>

            {/* Right Area: Preview */}
            <div ref={scrollContainerRef} className="flex-grow h-full overflow-auto custom-scrollbar bg-shadow-light p-4 relative">
                {/* Changed from flex justify-center to mx-auto for centering to prevent clipping when content is wider than viewport */}
                {/* ADDED pb-32 to increase bottom space significantly */}
                <div className="flex flex-col gap-8 items-center pb-32 min-w-[220mm] mx-auto">
                    
                    {/* --- PAGE 1: Financials --- */}
                    <div id="calculator-page-1" className="bg-white text-black shadow-xl p-[5mm] w-[210mm] min-h-[297mm] flex flex-col gap-4 relative" style={{ fontFamily: 'Arial, sans-serif' }}>
                        {/* Header */}
                        <div className="border-b-2 border-gray-200 pb-2 flex justify-between items-end">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-800 mb-1">Расчет дохода</h1>
                                <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">
                                    {selectedCity} • {transportType === 'foot' ? 'Пеший курьер' : transportType === 'bike' ? 'Велокурьер' : 'Автокурьер'}
                                </p>
                            </div>
                            <div className="text-right">
                                <div className="text-lg font-bold text-[#4ECDC4]">HR Manager PRO</div>
                                <p className="text-[10px] text-gray-400">Дата: {format(new Date(), 'dd.MM.yyyy')}</p>
                            </div>
                        </div>

                        {/* Beginner's Journey Infographic */}
                        <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 my-1">
                            <h3 className="text-[10px] text-gray-500 font-bold uppercase mb-2">Твои первые 24 часа</h3>
                            <div className="flex justify-between items-center relative px-2">
                                {/* Connector Line */}
                                <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gray-200 -z-0 -translate-y-1/2"></div>
                                
                                {/* Steps */}
                                {[
                                    { icon: <FileIcon size={12} />, title: "Регистрация", sub: "5 мин" },
                                    { icon: <TelegramIcon size={12} />, title: "Активация", sub: "Telegram/Офис" },
                                    { icon: <MapPinIcon size={12} />, title: "Выход на слот", sub: "В тот же день" },
                                    { icon: <RubleIcon size={12} />, title: "Первые деньги", sub: "На следующий день", isLast: true },
                                ].map((step, idx) => (
                                    <div key={idx} className="flex flex-col items-center relative z-10 bg-gray-50 px-1">
                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 shadow-sm border border-white ${step.isLast ? 'bg-[#00C853] text-white' : 'bg-white text-gray-500'}`}>
                                            {step.icon}
                                        </div>
                                        <div className="text-center">
                                            <p className={`text-[9px] font-bold leading-none ${step.isLast ? 'text-[#00C853]' : 'text-gray-700'}`}>{step.title}</p>
                                            <p className="text-[7px] text-gray-400 leading-none mt-0.5">{step.sub}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Top Metrics Grid */}
                        <div className="grid grid-cols-4 gap-2 mb-2">
                            <div className="border border-gray-200 rounded p-2 bg-gray-50 text-center flex flex-col justify-center">
                                <p className="text-[9px] text-gray-500 uppercase font-semibold">Слот ({hoursPerShift}ч)</p>
                                <p className="text-lg font-bold text-gray-800 mt-0.5">{Math.round(calculations.netDailyMax).toLocaleString('ru-RU')} ₽</p>
                            </div>
                            <div className="border border-gray-200 rounded p-2 bg-gray-50 text-center flex flex-col justify-center">
                                <p className="text-[9px] text-gray-500 uppercase font-semibold">Неделя</p>
                                <p className="text-lg font-bold text-[#4ECDC4] mt-0.5">{Math.round(calculations.netWeeklyMax).toLocaleString('ru-RU')} ₽</p>
                            </div>
                            <div className="border border-gray-200 rounded p-2 bg-gray-50 text-center flex flex-col justify-center relative overflow-hidden">
                                {calculations.totalBonuses > 0 && <div className="absolute top-0 right-0 w-3 h-3 bg-[#A066FF] rounded-bl-lg"></div>}
                                <p className="text-[9px] text-gray-500 uppercase font-semibold">Месяц</p>
                                <p className="text-lg font-bold text-[#FFAB00] mt-0.5">{Math.round(calculations.netMonthlyMax).toLocaleString('ru-RU')} ₽</p>
                            </div>
                            <div className="border border-gray-200 rounded p-2 bg-gray-50 text-center flex flex-col justify-center border-l-4 border-l-[#A066FF]">
                                <p className="text-[9px] text-gray-500 uppercase font-semibold">Час (Net)</p>
                                <p className="text-lg font-bold text-[#A066FF] mt-0.5">~{Math.round(calculations.realHourlyRate)} ₽</p>
                                <p className="text-[7px] text-gray-400 leading-none mt-0.5">эффективная</p>
                            </div>
                        </div>

                        {/* Market Comparison Chart (Replaces Dream Widget) */}
                        <div className="bg-white border border-gray-200 rounded p-4 mb-2 shadow-sm">
                            <h3 className="text-xs font-bold text-gray-600 uppercase mb-4 text-center tracking-wider">Сравнение с рынком (Руб/Мес)</h3>
                            <div className="flex items-end justify-around h-32 gap-3 px-2">
                                {marketComparisonStats.items.map((item, idx) => (
                                    <div key={idx} className="flex flex-col items-center gap-1 flex-1 h-full justify-end">
                                        <span className="text-[9px] font-bold text-gray-500 bg-gray-100 px-1.5 rounded">{Math.round(item.amount/1000)}к</span>
                                        <div 
                                            className="w-full bg-gray-300 rounded-t transition-all duration-500 hover:bg-gray-400" 
                                            style={{height: `${item.heightPercent}%`}}
                                        ></div>
                                        <div className="text-center h-6">
                                            <p className="text-[8px] font-bold text-gray-600 leading-none">{item.label}</p>
                                            <p className="text-[7px] text-gray-400 leading-none mt-0.5">{item.sub}</p>
                                        </div>
                                    </div>
                                ))}
                                {/* Courier Column - Highlighted */}
                                <div className="flex flex-col items-center gap-1 flex-1 h-full justify-end relative group">
                                    <div className="absolute -top-7 transform transition-transform duration-500 hover:scale-110">
                                        <div className="bg-[#4ECDC4] text-white text-[9px] font-black px-2 py-1 rounded shadow-md uppercase tracking-wide whitespace-nowrap">
                                            x{marketComparisonStats.multiplier} БОЛЬШЕ
                                        </div>
                                        <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-[#4ECDC4] mx-auto"></div>
                                    </div>
                                    <span className="text-[10px] font-bold text-[#FFAB00] bg-[#FFAB00]/10 px-1.5 rounded border border-[#FFAB00]/20">
                                        {Math.round(marketComparisonStats.courierIncome/1000)}к
                                    </span>
                                    <div 
                                        className="w-full bg-[#FFAB00] rounded-t shadow-lg transition-all duration-500" 
                                        style={{height: `${marketComparisonStats.courierHeightPercent}%`}}
                                    ></div>
                                    <div className="text-center h-6">
                                        <p className="text-[9px] font-black text-gray-800 leading-none uppercase">Курьер</p>
                                        <p className="text-[7px] text-gray-400 leading-none mt-0.5">(Вы)</p>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-3 text-center">
                                <p className="text-[10px] text-gray-500 italic bg-gray-50 inline-block px-3 py-1 rounded-full border border-gray-100">
                                    "Зачем работать 8 часов в офисе за копейки?"
                                </p>
                            </div>
                        </div>

                        {/* Real Goals Section (Comparison) */}
                        <div className="grid grid-cols-3 gap-2 mb-4">
                            {/* Week */}
                            <div className="bg-white border border-gray-200 rounded p-2 flex flex-col justify-between shadow-sm">
                                <div className="flex justify-between items-start mb-1">
                                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wide">1 Неделя</span>
                                    <div className="text-[#4ECDC4]"><CreditCardIcon size={14} /></div>
                                </div>
                                <div className="text-lg font-black text-gray-800 leading-none mb-1">
                                    {Math.round(calculations.netWeeklyMax).toLocaleString()} ₽
                                </div>
                                <div className="text-[9px] text-gray-600 font-medium leading-tight h-5 overflow-hidden">
                                    Аренда жилья / Бренд. кроссовки
                                </div>
                            </div>
                            {/* Month */}
                            <div className="bg-white border border-gray-200 rounded p-2 flex flex-col justify-between shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-bl from-[#FFAB00]/20 to-transparent rounded-bl-full"></div>
                                <div className="flex justify-between items-start mb-1 relative z-10">
                                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wide">1 Месяц</span>
                                    <div className="text-[#FFAB00]"><SmartphoneIcon size={14} /></div>
                                </div>
                                <div className="text-lg font-black text-gray-800 leading-none mb-1 relative z-10">
                                    {Math.round(calculations.netMonthlyMax).toLocaleString()} ₽
                                </div>
                                <div className="text-[9px] text-gray-600 font-medium leading-tight h-5 overflow-hidden relative z-10">
                                    iPhone 17 / Авто (ВАЗ)
                                </div>
                            </div>
                            {/* Quarter */}
                            <div className="bg-white border border-gray-200 rounded p-2 flex flex-col justify-between shadow-sm">
                                <div className="flex justify-between items-start mb-1">
                                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wide">3 Месяца</span>
                                    <div className="text-[#A066FF]"><CarIcon size={14} /></div>
                                </div>
                                <div className="text-lg font-black text-gray-800 leading-none mb-1">
                                    {Math.round(calculations.netQuarterly).toLocaleString()} ₽
                                </div>
                                <div className="text-[9px] text-gray-600 font-medium leading-tight h-5 overflow-hidden">
                                    Взнос ипотеки / Закрытие долгов
                                </div>
                            </div>
                        </div>

                        {/* Parameters Text Block */}
                        <div className="flex gap-4 text-[10px] text-gray-600 bg-gray-50 p-2 rounded border border-gray-100 mb-4">
                            <div className="flex-1"><span className="font-bold block text-gray-800">График:</span>{shiftsPerWeek} дней по {hoursPerShift} ч.</div>
                            <div className="flex-1"><span className="font-bold block text-gray-800">Бонусы:</span>{calculations.totalBonuses > 0 ? `Включены (+${calculations.totalBonuses.toLocaleString()}₽)` : 'Не выбраны'}</div>
                            <div className="flex-1"><span className="font-bold block text-gray-800">Условия:</span>{deductTax ? 'Налог 6% вычтен.' : 'До налога.'} {deductExpenses ? 'Расходы учтены.' : ''}</div>
                        </div>

                        {/* Charts Section */}
                        <div className="flex flex-col gap-4 flex-grow">
                            <div className="h-auto w-full border border-gray-100 rounded p-3 flex flex-col bg-white">
                                <h4 className="text-xs font-bold text-gray-700 mb-2 text-center flex-shrink-0">Прогноз {deductTax || deductExpenses ? 'чистого' : ''} месячного дохода (в зависимости от часов)</h4>
                                <div className="h-full w-full relative min-h-0 flex-grow"><Line data={hoursChartData} options={paperChartOptions} /></div>
                                <p className="text-[9px] text-gray-500 mt-2 text-center leading-tight">Чем больше часов в слоте, тем выше потенциальный доход. Учтены регулярные выплаты и выбранные бонусы.</p>
                            </div>
                            
                            <div className="w-full border border-gray-100 rounded p-3 flex flex-col justify-center">
                                <h4 className="text-xs font-bold text-gray-700 mb-2 border-b border-gray-200 pb-1">Детализация (мес)</h4>
                                <div className="space-y-2 text-xs flex-grow py-1 overflow-y-auto">
                                    <div className="flex justify-between"><span className="text-gray-500">Налог (СМЗ 6%)</span><span className="font-medium text-gray-800">{deductTax ? `-${calculations.deductions.tax.toLocaleString()} ₽` : '0 ₽'}</span></div>
                                    <div className="flex justify-between"><span className="text-gray-500">{isRented && transportType === 'bike' ? 'Аренда т/с' : 'Расходы (Транспорт)'}</span><span className="font-medium text-gray-800">{deductExpenses ? `-${calculations.deductions.expenses.toLocaleString()} ₽` : '0 ₽'}</span></div>
                                    {includeNewcomerBonus && (
                                        <div className="flex justify-between border-t border-dashed border-gray-200 pt-1 mt-1"><span className="text-gray-500">Бонус новичка</span><span className="font-medium text-[#FFAB00]">+{calculations.newcomerBonus.toLocaleString()} ₽</span></div>
                                    )}
                                    {friendsCount > 0 && (
                                        <div className="flex justify-between"><span className="text-gray-500">За друзей ({friendsCount})</span><span className="font-medium text-[#FFAB00]">+{calculations.referralBonus.toLocaleString()} ₽</span></div>
                                    )}
                                    <div className="border-t border-gray-200 pt-2 mt-auto flex justify-between font-bold text-sm"><span className="text-gray-600">Итого вычетов</span><span className="text-red-500">-{((deductTax ? calculations.deductions.tax : 0) + (deductExpenses ? calculations.deductions.expenses : 0)).toLocaleString()} ₽</span></div>
                                </div>
                            </div>
                        </div>
                        
                        <div className="mt-auto border-t pt-2 text-center text-[8px] text-gray-400">Страница 1 из 2. Сгенерировано системой HR Manager PRO.</div>
                    </div>

                    {/* --- PAGE 2: Workload & Details --- */}
                    <div id="calculator-page-2" className="bg-white text-black shadow-xl p-[5mm] w-[210mm] min-h-[297mm] flex flex-col gap-4 relative" style={{ fontFamily: 'Arial, sans-serif' }}>
                        <div className="border-b-2 border-gray-200 pb-2 flex justify-between items-end">
                            <div><h1 className="text-xl font-bold text-gray-700 mb-1">Прогноз нагрузки и детали</h1><p className="text-xs text-gray-500 uppercase tracking-wide">Дополнительная информация</p></div>
                            <div className="text-right"><div className="text-lg font-bold text-[#4ECDC4]">HR Manager PRO</div></div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 h-64">
                            <div className="w-full border border-gray-100 rounded p-3 flex flex-col bg-white relative">
                                <h4 className="text-xs font-bold text-gray-700 mb-2 text-center flex-shrink-0">Прогноз: Кол-во заказов</h4>
                                <div className="flex-grow w-full relative min-h-0"><Bar data={ordersData} options={barOptions} /></div>
                                <div className="absolute top-3 right-3 text-[8px] bg-gray-100 px-1 rounded text-gray-500">Оценка</div>
                                <p className="text-[8px] text-gray-400 mt-1 text-center">~{calculations.workload.ordersPerShift} за смену / ~{calculations.workload.ordersPerWeek} за неделю</p>
                            </div>
                            <div className="w-full border border-gray-100 rounded p-3 flex flex-col bg-white relative">
                                <h4 className="text-xs font-bold text-gray-700 mb-2 text-center flex-shrink-0">Прогноз: Расстояние (КМ)</h4>
                                <div className="flex-grow w-full relative min-h-0"><Bar data={distanceData} options={barOptions} /></div>
                                <div className="absolute top-3 right-3 text-[8px] bg-gray-100 px-1 rounded text-gray-500">~ км</div>
                                <p className="text-[8px] text-gray-400 mt-1 text-center">~{calculations.workload.kmPerShift} км за смену / ~{calculations.workload.kmPerWeek} км за неделю</p>
                            </div>
                        </div>

                        <div className="p-4 bg-blue-50 border-l-4 border-accent rounded-r text-[10px] text-gray-700 leading-relaxed">
                            <h4 className="font-bold text-gray-800 mb-2 text-xs">Что означает эта нагрузка?</h4>
                            <p className="mb-2"><strong>Интенсивность:</strong> {transportType === 'auto' ? 'Для автокурьера 3-4 заказа в час — это динамичный темп. Учитывайте пробки.' : transportType === 'bike' ? 'Для велокурьера 2.5-3 заказа в час требуют хорошей формы.' : 'Для пешего курьера 2 заказа в час — комфортный темп.'}</p>
                            <p>{calculations.projectedOrdersMonth >= currentBonusConfig.newcomerGoal ? '✅ Ваш прогноз нагрузки позволяет выполнить условия для получения Бонуса Новичка.' : '⚠️ Для получения полного Бонуса Новичка может потребоваться больше смен/часов.'}</p>
                        </div>
                        
                        <div className="mt-3 p-3 bg-green-50 border-l-4 border-green-500 rounded-r flex items-start gap-3 shadow-sm">
                            <div className="p-1.5 bg-white rounded-full text-green-600 mt-0.5">
                                 <CreditCardIcon size={16} />
                            </div>
                            <div>
                                <h4 className="font-bold text-green-800 text-xs mb-0.5 uppercase tracking-wide">Живые деньги: Выплаты ежедневно</h4>
                                <p className="text-[10px] text-green-700 leading-relaxed">
                                    Не жди зарплату месяц. Выводи деньги на карту <strong>каждый день</strong> после смены через «Мой Налог» или баланс Яндекс Про.
                                </p>
                            </div>
                        </div>
                        
                        <div className="mt-4 flex-grow flex flex-col gap-3">
                            <h4 className="text-xs font-bold text-gray-700 border-b border-gray-200 pb-1">Анатомия заработка 2025-2026</h4>
                            
                            <div className="flex gap-4 mb-2">
                                <div className="w-1/2 border border-gray-100 rounded p-2 flex flex-col bg-white">
                                    <h4 className="text-xs font-bold text-gray-700 mb-1 text-center">Структура дохода (Пример)</h4>
                                    <div className="flex-grow w-full relative min-h-0 flex justify-center h-28"><Doughnut data={compositionData} options={doughnutOptions} /></div>
                                </div>
                                <div className="w-1/2 flex flex-col justify-center">
                                     <div className="bg-gray-100 p-2 rounded text-[8px] font-mono border border-gray-300">
                                        <strong>Пример (Вело, 1 заказ):</strong><br/>
                                        Пришел (55₽) + Вручил (55₽) + 3км пути (75₽) = База 185₽.<br/>
                                        Коэфф x1.4: 185 * 1.4 = 259₽.<br/>
                                        + Чаевые 50₽ = <strong>ИТОГО 309₽</strong> за 30 мин.
                                    </div>
                                    <div className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-center mt-2">
                                        <p className="text-[8px] text-gray-500 uppercase font-bold mb-1">Формула</p>
                                        <div className="flex justify-center items-center gap-1 text-[8px] font-bold text-gray-700 flex-wrap">
                                            <span className="px-1 py-0.5 rounded bg-[#4ECDC4]/20 text-[#4ECDC4]">База</span>+
                                            <span className="px-1 py-0.5 rounded bg-[#2E86DE]/20 text-[#2E86DE]">КМ</span>×
                                            <span className="px-1 py-0.5 rounded bg-[#A066FF]/20 text-[#A066FF]">Спрос</span>+
                                            <span className="px-1 py-0.5 rounded bg-[#FFAB00]/20 text-[#FFAB00]">Бонусы</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-[9px] text-gray-600 leading-relaxed text-justify">
                                <div>
                                    <p className="mb-2"><strong className="text-gray-800">1. Оплата за заказ (Базовая часть):</strong><br/>
                                    Фиксированная сумма за действия. Делится на две части: <strong>Прибытие</strong> в ресторан (40-60₽) и <strong>Вручение</strong> клиенту (40-60₽). В мультизаказе оплачивается одно прибытие и два вручения.</p>
                                    
                                    <p className="mb-2"><strong className="text-gray-800">2. Оплата за расстояние (КМ):</strong><br/>
                                    Оплачивается весь путь: до ресторана и до клиента. Тариф 20-35₽/км. Считается по навигатору (оптимальный маршрут). Срезать дворами выгодно!</p>
                                    
                                    <p className="mb-2"><strong className="text-gray-800">3. Коэффициенты спроса (x1.4...x3.0):</strong><br/>
                                    Самая выгодная часть. Множитель применяется к базе и километражу. Зависит от погоды (дождь/снег), нехватки курьеров и локации (центр/спальные районы).</p>
                                </div>
                                <div>
                                    <p className="mb-2"><strong className="text-gray-800">4. Компенсации:</strong><br/>
                                    Платное ожидание (если заказ не готов), доплата за тяжелый заказ (&gt;10кг), компенсация проезда (редко).</p>
                                    
                                    <p className="mb-2"><strong className="text-gray-800">5. Бонусы (Мотивация):</strong><br/>
                                    • <strong>Персональные цели:</strong> +500₽ за 15 заказов в день (пример).<br/>
                                    • <strong>Минимальная гарантия:</strong> Оплата простоя на плановых слотах (например, 150₽/час), если нет заказов.</p>
                                    
                                    <div className="bg-red-50 p-2 rounded border border-red-100 mb-2">
                                        <p className="font-bold mb-1">Расходы (вычитаются):</p>
                                        <ul className="list-disc pl-3 space-y-0.5">
                                            <li>Налог СМЗ (6%) и Штрафы (редко)</li>
                                            <li><strong>Вело:</strong> Аренда транспорта (150–300₽/сутки)</li>
                                            <li><strong>Авто:</strong> Бензин (~500₽/смена) + Амортизация (~10–15%)</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-auto p-2 bg-gray-100 rounded text-[8px] text-gray-500 text-center italic">* Информация носит справочный характер и не является гарантией дохода.</div>
                        </div>

                        {/* CTA Section - QR Code */}
                        <div className="mt-auto mb-4 p-3 bg-gray-900 rounded-xl flex items-center justify-between relative overflow-hidden border border-gray-800 shadow-lg print:bg-gray-900 text-white">
                            {/* Decorative gradients */}
                            <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-[#4ECDC4] rounded-full blur-[50px] opacity-20"></div>
                            
                            <div className="relative z-10 flex-1 pr-4">
                                <h3 className="text-lg font-black uppercase leading-none mb-1 text-white">
                                    Готов <span className="text-[#4ECDC4]">зарабатывать?</span>
                                </h3>
                                <p className="text-[9px] text-gray-400 mb-2 leading-relaxed">
                                    Самое лучшее время — сейчас. Забери свои бонусы и начни получать доход уже завтра.
                                </p>
                                <a 
                                    id="cta-button-link"
                                    href={REG_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center bg-[#4ECDC4] text-gray-900 text-[10px] font-bold px-4 py-2 rounded shadow-lg hover:bg-[#3db8ad] transition-colors uppercase tracking-wide no-underline"
                                >
                                    Активировать аккаунт
                                </a>
                            </div>
                            
                            <div className="relative z-10 bg-white p-1.5 rounded-lg flex-shrink-0">
                                <img 
                                    src={`https://quickchart.io/qr?text=${encodeURIComponent(REG_URL)}&size=200&light=ffffff&dark=000000&margin=1`}
                                    alt="Registration QR" 
                                    className="w-20 h-20"
                                    crossOrigin="anonymous"
                                />
                            </div>
                        </div>

                        <div className="mt-auto border-t pt-2 text-center text-[8px] text-gray-400">Страница 2 из 2. Сгенерировано автоматически системой HR Manager PRO.</div>
                    </div>
                </div>
            </div>
        </main>
    );
};

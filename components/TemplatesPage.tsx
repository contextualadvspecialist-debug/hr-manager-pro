
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTemplates } from '../hooks/useTemplates';
import { NeumorphicButton } from './NeumorphicButton';
import { HighlightTextarea } from './HighlightTextarea';
import { CheckIcon, ResetIcon } from './icons';
import { AnimatePresence, motion } from 'framer-motion';
import { TEMPLATE_DEFINITIONS } from '../utils/templateDefaults';

// Mock data for preview
const mockContact = {
    firstName: 'Иван',
    city: 'Москва',
    vacancy: 'Автокурьер'
};



const declineCity = (city: string): string => {
    if (!city) return 'вашем городе';
    const lower = city.trim().toLowerCase();
    const exceptions: Record<string, string> = {
        'москва': 'Москве', 'санкт-петербург': 'Санкт-Петербурге',
        'новосибирск': 'Новосибирске', 'екатеринбург': 'Екатеринбурге',
        'казань': 'Казани', 'нижний новгород': 'Нижнем Новгороде',
        'челябинск': 'Челябинске', 'самара': 'Самаре', 'омск': 'Омске',
        'ростов-на-дону': 'Ростове-на-Дону', 'уфа': 'Уфе',
        'красноярск': 'Красноярске', 'воронеж': 'Воронеже',
        'пермь': 'Перми', 'волгоград': 'Волгограде', 'краснодар': 'Краснодаре',
        'саратов': 'Саратове', 'тюмень': 'Тюмени', 'тольятти': 'Тольятти',
        'ижевск': 'Ижевске', 'барнаул': 'Барнауле',
        'ульяновск': 'Ульяновске', 'иркутск': 'Иркутске',
        'хабаровск': 'Хабаровске', 'махачкала': 'Махачкале',
        'владивосток': 'Владивостоке', 'ярославль': 'Ярославле',
        'оренбург': 'Оренбурге', 'томск': 'Томске', 'кемерово': 'Кемерово',
        'новокузнецк': 'Новокузнецке', 'рязань': 'Рязани', 'астрахань': 'Астрахани',
        'набережные челны': 'Набережных Челнах', 'пенза': 'Пензе', 'киров': 'Кирове',
        'липецк': 'Липецке', 'чебоксары': 'Чебоксарах', 'балашиха': 'Балашихе',
        'калининград': 'Калининграде', 'тула': 'Туле', 'курск': 'Курске',
        'сочи': 'Сочи', 'тверь': 'Твери', 'магнитогорск': 'Магнитогорске',
        'брянск': 'Брянске', 'иваново': 'Иванове',
        'ставрополь': 'Ставрополе', 'белгород': 'Белгороде',
        'владимир': 'Владимире', 'смоленск': 'Смоленске',
        'архангельск': 'Архангельске', 'мурманск': 'Мурманске',
        'псков': 'Пскове', 'калуга': 'Калуге',
        'орёл': 'Орле', 'орел': 'Орле', 'нижний тагил': 'Нижнем Тагиле',
        'великий новгород': 'Великом Новгороде',
        'волжский': 'Волжском', 'грозный': 'Грозном', 'нальчик': 'Нальчике',
        'ессентуки': 'Ессентуках',
        'пятигорск': 'Пятигорске', 'кисловодск': 'Кисловодске',
        'московская область': 'Московской области',
        'ленинградская область': 'Ленинградской области',
        'видное': 'Видном', 'долгопрудный': 'Долгопрудном',
        'домодедово': 'Домодедово', 'железнодорожный': 'Железнодорожном',
        'жуковский': 'Жуковском', 'зеленоград': 'Зеленограде',
        'люберцы': 'Люберцах', 'мытищи': 'Мытищах', 'химки': 'Химках',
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

const getPreposition = (city: string): string => {
    const lower = city.toLowerCase().trim();
    if (/^[вф][бвгджзклмнпрстфхцчшщ]/.test(lower)) return 'во';
    return 'в';
};

export const TemplatesPage: React.FC = () => {
    const { templates: dbTemplates, saveTemplate } = useTemplates();
    const [selectedKey, setSelectedKey] = useState<string | null>(null);
    const [editorContent, setEditorContent] = useState('');
    const [isSaved, setIsSaved] = useState(false);
    
    const [cursorPosition, setCursorPosition] = useState<number | null>(null);

    // Merge DB templates with Hardcoded definitions to ensure UI is never empty
    const effectiveTemplates = useMemo(() => {
        return TEMPLATE_DEFINITIONS.map(def => {
            const dbTemplate = dbTemplates.find(t => t.key === def.key);
            return {
                ...def,
                content: dbTemplate ? dbTemplate.content : def.content // Prefer DB, fallback to code
            };
        });
    }, [dbTemplates]);

    // Initialize selection
    useEffect(() => {
        if (!selectedKey && effectiveTemplates.length > 0) {
            const first = effectiveTemplates.find(t => t.category === 'created');
            if (first) {
                setSelectedKey(first.key);
                setEditorContent(first.content);
            }
        }
    }, [effectiveTemplates, selectedKey]);

    const handleSelect = (key: string) => {
        const t = effectiveTemplates.find(temp => temp.key === key);
        if (t) {
            setSelectedKey(key);
            setEditorContent(t.content);
            setIsSaved(false);
        }
    };

    const handleSave = async () => {
        if (selectedKey) {
            const def = effectiveTemplates.find(t => t.key === selectedKey);
            if (def) {
                await saveTemplate(selectedKey, editorContent, {
                    title: def.title,
                    category: def.category,
                    description: def.description
                });
                setIsSaved(true);
                setTimeout(() => setIsSaved(false), 2000);
            }
        }
    };
    
    const handleReset = () => {
        if (selectedKey) {
            const def = TEMPLATE_DEFINITIONS.find(t => t.key === selectedKey);
            if (def && window.confirm('Вы уверены, что хотите сбросить шаблон к стандартному тексту?')) {
                setEditorContent(def.content);
                setIsSaved(false);
            }
        }
    };

    const insertVariable = (variable: string) => {
        if (cursorPosition !== null && cursorPosition >= 0) {
            const newContent = 
                editorContent.substring(0, cursorPosition) + 
                variable + 
                editorContent.substring(cursorPosition);
            setEditorContent(newContent);
            const newPos = cursorPosition + variable.length;
            setCursorPosition(newPos);
        } else {
            setEditorContent(prev => prev + variable);
        }
    };
    
    const handleTextareaEvent = (e: React.ChangeEvent<HTMLTextAreaElement> | React.MouseEvent<HTMLTextAreaElement> | React.KeyboardEvent<HTMLTextAreaElement>) => {
        setCursorPosition(e.currentTarget.selectionStart);
        if (e.type === 'change') {
             setEditorContent(e.currentTarget.value);
        }
    };

    const previewContent = React.useMemo(() => {
        if (!editorContent) return '';
        
        let text = editorContent;
        const cityDeclined = declineCity(mockContact.city);
        const cityPrep = `${getPreposition(cityDeclined)} ${cityDeclined}`;
        
        text = text.replace(/{{name}}/g, mockContact.firstName);
        text = text.replace(/{{city}}/g, mockContact.city);
        text = text.replace(/{{vacancy}}/g, mockContact.vacancy);
        text = text.replace(/{{city_prep}}/g, cityPrep);
        text = text.replace(/{{greeting}}/g, `Здравствуйте, ${mockContact.firstName}!`);
        text = text.replace(/{{greeting_informal}}/g, `Привет, ${mockContact.firstName}!`);
        text = text.replace(/{{g_shol}}/g, 'шёл');
        text = text.replace(/{{g_il}}/g, 'л');

        return text;
    }, [editorContent]);

    const categories = {
        'created': 'Этап: Создан',
        'invited': 'Этап: Приглашен в ХАБ',
        'reengagement': 'Возврат',
        'activated': 'Активированный'
    };

    return (
        <div className="h-full flex flex-col md:flex-row gap-6 p-4 md:p-6 overflow-hidden">
            {/* Sidebar */}
            <div className="w-full md:w-64 flex-shrink-0 bg-base rounded-2xl shadow-neumorphic p-4 overflow-y-auto custom-scrollbar">
                <h2 className="text-xl font-bold text-text-primary mb-4 px-2">Шаблоны</h2>
                
                {Object.entries(categories).map(([catKey, catLabel]) => (
                    <div key={catKey} className="mb-6">
                        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 px-2">{catLabel}</h3>
                        <div className="space-y-2">
                            {effectiveTemplates.filter(t => t.category === catKey).map(t => (
                                <button
                                    key={t.key}
                                    onClick={() => handleSelect(t.key)}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all duration-200 focus:outline-none ${
                                        selectedKey === t.key 
                                        ? 'bg-base shadow-neumorphic-inset text-accent font-bold' 
                                        : 'text-text-secondary hover:text-text-primary hover:bg-shadow-light'
                                    }`}
                                >
                                    {t.title}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Editor Area */}
            <div className="flex-grow flex flex-col min-w-0 gap-6">
                <div className="flex-grow bg-base rounded-2xl shadow-neumorphic p-6 flex flex-col min-h-0">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold text-text-primary">
                            {effectiveTemplates.find(t => t.key === selectedKey)?.title || 'Редактор'}
                        </h2>
                        <div className="text-xs text-text-secondary max-w-xs text-right hidden sm:block">
                            {effectiveTemplates.find(t => t.key === selectedKey)?.description}
                        </div>
                    </div>

                    {/* Toolbar */}
                    <div className="flex flex-wrap gap-2 mb-4 p-2 rounded-xl bg-shadow-light/50 border border-border-color/30">
                        <span className="text-xs font-bold text-text-secondary py-1 px-2">Переменные:</span>
                        {[
                            { label: 'Имя', val: '{{name}}' },
                            { label: 'Приветствие (Офиц)', val: '{{greeting}}' },
                            { label: 'Приветствие (Неофиц)', val: '{{greeting_informal}}' },
                            { label: 'Город (Им.п)', val: '{{city}}' },
                            { label: 'Город (Предл.п)', val: '{{city_prep}}' },
                            { label: 'Вакансия', val: '{{vacancy}}' },
                        ].map(v => (
                            <button 
                                key={v.val}
                                onClick={() => insertVariable(v.val)}
                                className="px-2 py-1 text-xs rounded-lg bg-base shadow-neumorphic-sm hover:text-accent transition-colors active:shadow-neumorphic-inset"
                                title={`Вставить ${v.val}`}
                            >
                                {v.label}
                            </button>
                        ))}
                    </div>

                    {/* Editor */}
                    <div className="flex-grow min-h-[300px] mb-4">
                        <HighlightTextarea 
                            value={editorContent} 
                            onChange={handleTextareaEvent}
                            onClick={handleTextareaEvent}
                            onKeyUp={handleTextareaEvent}
                            className="h-full w-full"
                            placeholder="Выделите шаблон слева..."
                        />
                    </div>

                    <div className="flex justify-end gap-4">
                        <NeumorphicButton 
                            onClick={handleReset} 
                            className="!text-text-secondary hover:!text-warning flex items-center gap-2"
                            title="Вернуть стандартный текст шаблона"
                        >
                            <ResetIcon size={18} />
                            <span className="hidden sm:inline">Сбросить</span>
                        </NeumorphicButton>
                        <NeumorphicButton 
                            onClick={handleSave} 
                            className={`font-bold min-w-[120px] transition-all duration-300 ${isSaved ? '!text-success' : '!text-accent'}`}
                        >
                            <AnimatePresence mode="wait">
                                {isSaved ? (
                                    <motion.div 
                                        key="saved"
                                        initial={{ opacity: 0, scale: 0.5 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.5 }}
                                        className="flex items-center gap-2"
                                    >
                                        <CheckIcon size={18} />
                                        Сохранено
                                    </motion.div>
                                ) : (
                                    <motion.div 
                                        key="save"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                    >
                                        Сохранить
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </NeumorphicButton>
                    </div>
                </div>
            </div>

            {/* Preview Column */}
            <div className="w-full md:w-80 flex-shrink-0 bg-base rounded-2xl shadow-neumorphic p-6 overflow-y-auto custom-scrollbar flex flex-col">
                <h3 className="text-lg font-bold text-text-primary mb-4">Предпросмотр</h3>
                
                <div className="bg-white/5 p-4 rounded-xl border border-white/10 mb-4 text-xs text-text-secondary">
                    <p><strong>Тестовый контакт:</strong></p>
                    <p>{mockContact.firstName}</p>
                    <p>{mockContact.city}</p>
                    <p>{mockContact.vacancy}</p>
                </div>

                <div className="bg-base shadow-neumorphic-inset rounded-xl p-4 flex-grow relative overflow-hidden">
                    <div className="absolute inset-0 overflow-y-auto custom-scrollbar p-4">
                        <div className="bg-[#DCF8C6] dark:bg-[#005C4B] p-3 rounded-lg rounded-tl-none shadow-sm text-sm text-black dark:text-gray-100 inline-block max-w-full break-words whitespace-pre-wrap">
                            {previewContent}
                            <div className="text-[10px] text-gray-500 dark:text-gray-300 text-right mt-1 opacity-70">
                                12:30
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

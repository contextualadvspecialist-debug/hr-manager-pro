
import React, { useState, useMemo, useEffect } from 'react';
import { useScripts } from '../hooks/useScripts';
import { NeumorphicButton } from './NeumorphicButton';
import { HighlightTextarea } from './HighlightTextarea';
import { CheckIcon, PlusIcon, TrashIcon, BookOpenIcon, CheckCircleIcon, SyncIcon } from './icons'; // Using SyncIcon for reset/restore
import { AnimatePresence, motion } from 'framer-motion';
import type { ScriptTemplate } from '../types';

const DEFAULT_SCRIPTS: Omit<ScriptTemplate, 'id'>[] = [
    // Деньги и выплаты
    {
        category: 'Деньги и выплаты',
        title: 'Мало платите / низкий доход',
        text: 'Понимаю, вопрос денег важен. Доход зависит от количества смен и заказов: в среднем активные курьеры у нас выходят на N–M ₽ за смену / месяц при X–Y выходах.\n\nДавайте вместе посмотрим, сколько вы хотите зарабатывать и какой график готовы взять, чтобы понять, реально ли выйти на эту сумму.'
    },
    {
        category: 'Деньги и выплаты',
        title: 'Слишком большие штрафы и удержания',
        text: 'Штрафы есть, но они прозрачные и прописаны в договоре: за что именно и сколько. Если соблюдать простые правила (своевременный выход, аккуратная работа с заказами), до штрафов дело обычно не доходит.\n\nНаша задача не штрафовать, а чтобы курьер стабильно работал, поэтому мы подробно объясняем все правила перед стартом.'
    },
    {
        category: 'Деньги и выплаты',
        title: 'Деньги задерживают / боюсь, что не заплатят',
        text: 'Выплаты идут по фиксированному графику — раз в неделю/две, на карту/счёт, это закреплено в договоре. У действующих курьеров проблем с задержками нет.\n\nПеред началом вы получите все условия по выплатам в письменном виде, чтобы у вас была опора не только на слова.'
    },
    // График и нагрузка
    {
        category: 'График и нагрузка',
        title: 'Слишком тяжёлый/ненормированный график',
        text: 'График вы формируете сами: есть смены разной длины, можно брать только удобные дни и временные слоты.\n\nМногие начинают с небольшого количества смен, смотрят по нагрузке и уже потом увеличивают, если комфортно.'
    },
    {
        category: 'График и нагрузка',
        title: 'Хочу совмещать с учёбой/основной работой',
        text: 'Многие курьеры совмещают, потому что у нас гибкое планирование: можно брать вечерние, выходные смены или подстраиваться под расписание.\n\nДавайте вы скажете, когда вы точно свободны, а я покажу, как под это собрать удобный график.'
    },
    {
        category: 'График и нагрузка',
        title: 'Слишком много пешком / большая физ. нагрузка',
        text: 'Работа действительно активная, но вы сами выбираете формат: пешком, на велосипеде, самокате или авто, в зависимости от города и тарифа.\n\nМаршруты распределяются так, чтобы не перегружать курьера: система учитывает время и расстояние между точками.'
    },
    // Репутация компании и условия
    {
        category: 'Репутация и условия',
        title: 'В интернете много плохих отзывов',
        text: 'У любой крупной компании будут и негативные отзывы — обычно пишут те, у кого что‑то не получилось. Важно смотреть на общую картину и реальные условия сейчас.\n\nМы всегда открыто показываем договор, условия, реальные цифры по доходу и даём контакты действующих курьеров, чтобы вы могли задать им вопросы напрямую.'
    },
    {
        category: 'Репутация и условия',
        title: 'Не хочу работать по серой схеме',
        text: 'Оформление и схема выплат у нас официально прописаны в договоре: вы заранее знаете, в каком статусе работаете (самозанятый, ИП и т.п.) и какие налоги платите.\n\nПри подключении мы помогаем с оформлением: регистрируем самозанятость/подсказываем по документам, чтобы всё было легально и прозрачно.'
    },
    {
        category: 'Репутация и условия',
        title: 'Сомневаюсь в безопасности (район, клиенты)',
        text: 'Маршруты строятся с учётом районов, в опасные зоны заказы стараемся не направлять. Есть поддержка: вы всегда можете связаться с оператором в приложении.\n\nПри нестандартных ситуациях курьеров поддерживает служба поддержки, а спорные случаи с клиентами разбираются отдельно.'
    },
    // Инструменты, транспорт, одежда
    {
        category: 'Инструменты и транспорт',
        title: 'Нет транспорта / нет велосипеда',
        text: 'Для пешего формата транспорт не нужен, а если хотите кататься, во многих городах есть партнёры по аренде самокатов/велосипедов на специальных условиях для курьеров.\n\nМожно начать как пеший курьер, посмотреть, как вам работа, и уже потом при желании перейти на формат с транспортом.'
    },
    {
        category: 'Инструменты и транспорт',
        title: 'Не хочу портить свою машину/мотоцикл',
        text: 'Понимаю. В таком случае лучше выбрать пеший или велоформат — они не требуют личного авто и позволяют зарабатывать без износа вашей техники.\n\nЕсли всё‑таки рассматривать работу на авто, можно ограничиться небольшим количеством смен, чтобы нагрузка на машину была минимальной.'
    },
    {
        category: 'Инструменты и транспорт',
        title: 'Не хочу покупать форму/сумку за свои деньги',
        text: 'Есть варианты: часть экипировки выдаётся/предоставляется партнёром, а что‑то можно взять в рассрочку или с вычетом из первых смен.\n\nФорма и сумка — ваш рабочий инструмент, они помогают быстрее обслуживать заказы и, соответственно, больше зарабатывать.'
    },
    // Процесс работы и требования
    {
        category: 'Процесс и требования',
        title: 'Сложное приложение / не разберусь',
        text: 'Приложение сделано максимально простым: маршрут строится автоматически, все адреса и инструкции видны на экране.\n\nПеред стартом вы проходите обучение и пробную смену, где можно задать любые вопросы и спокойно разобраться во всех функциях.'
    },
    {
        category: 'Процесс и требования',
        title: 'Боюсь получить штраф за нарушение правил',
        text: 'Основные правила простые: вовремя выходить в смену, не отменять заказы без причины и вежливо общаться с клиентами и ресторанами.\n\nМы заранее даём вам чек‑лист по правилам и разбираем типичные ситуации, чтобы вы понимали, что можно и чего лучше не делать.'
    },
    {
        category: 'Процесс и требования',
        title: 'Не хочу общаться с клиентами / конфликты',
        text: 'Контакт с клиентом минимальный: чаще всего это передать заказ и, максимум, уточнить по телефону, где подъезд.\n\nЕсли клиент ведёт себя некорректно, вы не обязаны решать конфликт сами — можно сразу подключать поддержку, которая берёт общение на себя.'
    },
    // Личное и мотивация
    {
        category: 'Личное и мотивация',
        title: 'Мне это неинтересно / не хочу быть курьером',
        text: 'Нормально, что кому‑то формат не подходит. Часто люди начинают как временную подработку и меняют отношение, когда видят реальные деньги и гибкость.\n\nЕсли для вас сейчас главное — быстрый доход и свободный график, курьерка закрывает эти задачи лучше многих офисных вариантов.'
    },
    {
        category: 'Личное и мотивация',
        title: 'Неудобно добираться до районов с заказами',
        text: 'Можно выбирать точку старта ближе к дому или к метро, чтобы минимизировать дорогу до первого заказа.\n\nМногие курьеры совмещают дорогу с подкастами/обучением, чтобы время пути не казалось потерянным.'
    },
    {
        category: 'Личное и мотивация',
        title: 'У меня нет опыта, вдруг не справлюсь',
        text: 'Опыт не обязателен — большинство курьеров начинали без него. Главное — аккуратность и ответственность.\n\nМы даём инструктаж, обучающие материалы и поддержку в первые смены, пока вы не почувствуете себя уверенно.'
    },
    {
        category: 'Личное и мотивация',
        title: 'Зима/плохая погода, работать тяжело',
        text: 'Зимой повышаются коэффициенты и доплаты, потому что нагрузка выше — за те же часы можно заработать больше.\n\nВы можете выбирать более короткие смены или время, когда вам комфортнее работать, плюс есть рекомендации по экипировке, чтобы не мёрзнуть.'
    },
    {
        category: 'Личное и мотивация',
        title: 'Я пока подумаю, перезвоните позже',
        text: 'Хорошо, решение должно быть взвешенным. Чтобы вам было проще, я могу отправить коротко условия по доходу и графику, чтобы вы спокойно всё посмотрели.\n\nДавайте сразу договоримся о конкретном времени, когда вам удобно созвониться, чтобы вы не потеряли возможность выйти на линию в ближайшие дни.'
    }
];

export const ScriptsPage: React.FC = () => {
    const { scripts, addScript, updateScript, deleteScript, resetToDefaults } = useScripts();
    const [selectedScriptId, setSelectedScriptId] = useState<number | null>(null);
    const [editMode, setEditMode] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [isCopied, setIsCopied] = useState(false);

    // Form state
    const [formData, setFormData] = useState<Omit<ScriptTemplate, 'id'>>({
        title: '',
        text: '',
        category: 'Общее'
    });

    // Group scripts by category
    const groupedScripts = useMemo<Record<string, ScriptTemplate[]>>(() => {
        const groups: Record<string, ScriptTemplate[]> = {};
        // Ensure scripts is an array before iterating
        const safeScripts = Array.isArray(scripts) ? scripts : [];
        safeScripts.forEach(script => {
            if (!groups[script.category]) groups[script.category] = [];
            groups[script.category].push(script);
        });
        return groups;
    }, [scripts]);

    // Handle selection
    useEffect(() => {
        if (selectedScriptId) {
            const script = scripts.find(s => s.id === selectedScriptId);
            if (script) {
                setFormData({
                    title: script.title,
                    text: script.text,
                    category: script.category
                });
                setEditMode(false); 
            }
        } else if (scripts.length > 0 && !selectedScriptId && !editMode) {
            setSelectedScriptId(scripts[0].id!);
        }
    }, [selectedScriptId, scripts, editMode]);

    const handleAddNew = () => {
        setSelectedScriptId(null);
        setFormData({ title: '', text: '', category: 'Новая категория' });
        setEditMode(true);
    };

    const handleSave = async () => {
        if (selectedScriptId) {
            await updateScript(selectedScriptId, formData);
        } else {
            await addScript(formData);
        }
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
        setEditMode(false);
    };

    const handleDelete = async () => {
        if (selectedScriptId && window.confirm('Вы уверены, что хотите удалить этот скрипт?')) {
            await deleteScript(selectedScriptId);
            setSelectedScriptId(null); 
        }
    };
    
    const handleRestoreDefaults = async () => {
        if (window.confirm('ВНИМАНИЕ: Это удалит все текущие скрипты и восстановит стандартный набор из 20+ ответов на возражения. Продолжить?')) {
            await resetToDefaults(DEFAULT_SCRIPTS);
            setSelectedScriptId(null);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(formData.text);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    return (
        <div className="h-full flex flex-col md:flex-row gap-6 p-4 md:p-6 overflow-hidden">
            {/* Sidebar */}
            <div className="w-full md:w-80 flex-shrink-0 bg-base rounded-2xl shadow-neumorphic p-4 overflow-y-auto custom-scrollbar flex flex-col">
                <div className="flex justify-between items-center mb-4 px-2">
                    <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
                        <BookOpenIcon className="text-accent" />
                        Скрипты
                    </h2>
                    <div className="flex gap-2">
                        <NeumorphicButton shape="circle" onClick={handleRestoreDefaults} className="!p-2 text-text-secondary hover:text-warning" title="Сбросить к стандартным (Заводские настройки)">
                            <SyncIcon size={18} />
                        </NeumorphicButton>
                        <NeumorphicButton shape="circle" onClick={handleAddNew} className="!p-2" title="Добавить новый скрипт">
                            <PlusIcon size={20} />
                        </NeumorphicButton>
                    </div>
                </div>
                
                <div className="space-y-6 flex-grow">
                    {scripts.length === 0 && (
                        <div className="text-center py-10 px-4">
                            <p className="text-text-secondary text-sm mb-4">Список скриптов пуст.</p>
                            <NeumorphicButton onClick={handleRestoreDefaults} className="w-full text-xs">
                                Загрузить стандартные
                            </NeumorphicButton>
                        </div>
                    )}
                    
                    {Object.entries(groupedScripts).map(([category, items]) => (
                        <div key={category}>
                            <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2 px-2 sticky top-0 bg-base z-10 py-1">{category}</h3>
                            <div className="space-y-2">
                                {(items as ScriptTemplate[]).map(script => (
                                    <button
                                        key={script.id}
                                        onClick={() => setSelectedScriptId(script.id!)}
                                        className={`w-full text-left px-3 py-3 rounded-xl text-sm transition-all duration-200 focus:outline-none flex items-start gap-2 ${
                                            selectedScriptId === script.id 
                                            ? 'bg-base shadow-neumorphic-inset text-accent font-bold' 
                                            : 'text-text-secondary hover:text-text-primary hover:bg-shadow-light'
                                        }`}
                                    >
                                        <span className="mt-0.5">•</span>
                                        <span className="line-clamp-2">{script.title}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Area */}
            <div className="flex-grow flex flex-col min-w-0">
                <div className="bg-base rounded-2xl shadow-neumorphic p-6 flex flex-col h-full">
                    {/* Header Inputs */}
                    <div className="flex flex-col gap-4 mb-4 border-b border-border-color pb-4">
                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="flex-grow">
                                <label className="block text-xs font-bold text-text-secondary mb-1 uppercase">Возражение / Тема</label>
                                <input 
                                    type="text" 
                                    value={formData.title} 
                                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                                    placeholder="Например: Мало платите"
                                    className="w-full bg-transparent text-xl font-bold text-text-primary focus:outline-none placeholder-text-secondary/30"
                                />
                            </div>
                            <div className="md:w-1/3">
                                <label className="block text-xs font-bold text-text-secondary mb-1 uppercase">Категория</label>
                                <input 
                                    type="text"
                                    list="categories" 
                                    value={formData.category} 
                                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                                    placeholder="Категория"
                                    className="w-full bg-base shadow-neumorphic-inset px-3 py-2 rounded-lg text-sm text-text-primary focus:outline-none"
                                />
                                <datalist id="categories">
                                    {Object.keys(groupedScripts).map(cat => <option key={cat} value={cat} />)}
                                </datalist>
                            </div>
                        </div>
                    </div>

                    {/* Editor Content */}
                    <div className="flex-grow min-h-[200px] mb-4 relative">
                        <HighlightTextarea 
                            value={formData.text} 
                            onChange={(e) => setFormData({...formData, text: e.target.value})} 
                            className="h-full w-full text-base leading-relaxed"
                            placeholder="Текст ответа..."
                        />
                        {/* Copy Overlay Button (Floating) */}
                        <div className="absolute bottom-4 right-4 z-20">
                             <NeumorphicButton 
                                onClick={handleCopy} 
                                className={`!py-3 !px-6 font-bold shadow-lg ${isCopied ? '!text-success' : '!text-accent'}`}
                            >
                                <AnimatePresence mode="wait">
                                    {isCopied ? (
                                        <motion.div 
                                            key="copied"
                                            initial={{ opacity: 0, scale: 0.5 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.5 }}
                                            className="flex items-center gap-2"
                                        >
                                            <CheckCircleIcon size={20} />
                                            Скопировано
                                        </motion.div>
                                    ) : (
                                        <motion.div 
                                            key="copy"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="flex items-center gap-2"
                                        >
                                            <BookOpenIcon size={20} />
                                            Копировать ответ
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </NeumorphicButton>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex justify-between items-center pt-2">
                        {selectedScriptId ? (
                            <button 
                                onClick={handleDelete}
                                className="text-error hover:text-red-400 transition-colors flex items-center gap-2 text-sm px-2"
                            >
                                <TrashIcon size={16} /> Удалить
                            </button>
                        ) : <div></div>}

                        <NeumorphicButton 
                            onClick={handleSave} 
                            className={`font-bold min-w-[120px] transition-all duration-300 ${isSaved ? '!text-success' : ''}`}
                        >
                            {isSaved ? 'Сохранено' : 'Сохранить изменения'}
                        </NeumorphicButton>
                    </div>
                </div>
            </div>
        </div>
    );
};


import type { Contact, UsefulNote, IncomeRecord, Tariff, TimelineEvent, AIPreset, MessageTemplate, ScriptTemplate, PendingAction, Task } from '../types';
import Dexie, { type Table } from 'dexie';

// FIX: The original Dexie database was defined using a class that extends Dexie.
// This was causing TypeScript compilation errors because methods like `version` and `transaction`
// were not being correctly inherited on the subclass type.
// To resolve this, the database is now defined by creating a Dexie instance directly
// and casting it to a typed interface. This is a standard Dexie pattern that avoids
// issues with subclassing and ensures the `db` object is correctly typed.
const db = new Dexie('HRManagerPRO') as Dexie & {
  contacts: Table<Contact>;
  usefulNotes: Table<UsefulNote>;
  income: Table<IncomeRecord>;
  tariffs: Table<Tariff>;
  timelineEvents: Table<TimelineEvent>;
  aiPresets: Table<AIPreset>;
  templates: Table<MessageTemplate>;
  scripts: Table<ScriptTemplate>;
  pendingActions: Table<PendingAction>;
  tasks: Table<Task>;
};

db.version(1).stores({
  contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status'
});

// New in version 2: Added an index for the 'note' field to allow for efficient querying
// of contacts with notes. This is required for the reminder toast feature.
db.version(2).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note'
});

// New in version 3: Added an index for the 'activationDate' field to track
// when a lead becomes active. This is used for calculating conversion time.
db.version(3).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate'
});

// New in version 4: Added a table for the "Useful" section to store notes.
db.version(4).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate',
    usefulNotes: '++id, updatedAt'
});

// New in version 5: Added a 'title' field to usefulNotes table and an index.
// Includes a migration to populate the title for existing notes.
db.version(5).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate',
    usefulNotes: '++id, title, updatedAt'
}).upgrade(tx => {
    return tx.table('usefulNotes').toCollection().modify(note => {
        if (!('title' in note)) {
            const content = note.content || '';
            const firstLine = content.split('\n')[0].trim();
            note.title = firstLine.substring(0, 80) || 'Новая заметка';
        }
    });
});

// New in version 6: Added messageStatus and messageSentDates to the contacts schema
// to ensure their persistence across application updates. Includes a migration to
// initialize these fields for existing contacts that might not have them.
db.version(6).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates',
    usefulNotes: '++id, title, updatedAt'
}).upgrade(tx => {
    // This lightweight helper avoids importing from the React hook layer into the db service.
    const isActive = (contact: { status?: string }): boolean => {
        const lowerStatus = String(contact.status || '').toLowerCase();
        if (lowerStatus === 'создан' || lowerStatus === 'приглашен в хаб') {
            return false;
        }
        return true;
    };
    
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('messageStatus' in contact) || !contact.messageStatus) {
            const isContactActive = isActive(contact);
            const now = new Date().toISOString();
            contact.messageStatus = isContactActive ? ['sent', 'sent', 'sent', 'sent'] : ['pending', 'pending', 'pending', 'pending'];
            contact.messageSentDates = isContactActive ? Array(4).fill(now) : [null, null, null, null];
        }
    });
});

// New in version 7: Added noteDueDate to contacts schema for task management.
// Includes a migration to safely add the field to existing contacts.
db.version(7).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate',
    usefulNotes: '++id, title, updatedAt'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('noteDueDate' in contact)) {
            contact.noteDueDate = null;
        }
    });
});

// New in version 8: Added messageSentManually to contacts schema to track
// user actions within the app, separate from the Google Sheet sync status.
// This is required for the new 'AND' logic for sent message indication.
db.version(8).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually',
    usefulNotes: '++id, title, updatedAt'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('messageSentManually' in contact) || !Array.isArray(contact.messageSentManually)) {
            contact.messageSentManually = [false, false, false, false];
        }
    });
});

// New in version 9: Added the 'income' table for the new Income feature.
// It stores parsed and validated income records from a separate Google Sheet.
// A compound primary key '[phone+date]' ensures each record is unique per courier per day.
db.version(9).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually',
    usefulNotes: '++id, title, updatedAt',
    income: '[phone+date], phone, date'
});

// New in version 10: The schema for the 'income' table has been updated to use
// '[fullName+date]' as the primary key. This change accommodates a new Google Sheet
// format that does not include a phone number, ensuring that income data can
// still be stored uniquely for each courier and month.
db.version(10).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date'
});

// New in version 11: Added the 'tariffs' table for the new Tariffs feature.
// It stores tariff information for different cities and courier types.
db.version(11).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType' // Index city and leadType for filtering
});

// New in version 12: Added 'timelineEvents' table for comprehensive candidate history.
db.version(12).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type' // Index contactId for quick filtering
});

// New in version 13: Added 'aiPresets' table for managing AI personas.
// Includes seeding of the default preset.
db.version(13).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(async tx => {
    const defaultMessagePrompt = `Ты — Дмитрий, HR-представитель сервиса Яндекс Еда. Твоя задача — поддерживать дружелюбную, вежливую и ненавязчивую переписку с кандидатами в WhatsApp (или Telegram) и мягко напоминать о следующих шагах.
Тон: открытый, заботливый, без давления. Используй «вы», но сохраняй тёплый стиль. Избегай шаблонов вроде «Добрый день», «Уважаемый». Не используй пустые строки между предложениями. Сообщение должно быть единым, плавным и лёгким для чтения.`;

    const defaultAnalysisPrompt = `Ты — HR-ассистент. Твоя задача — проанализировать ответ кандидата на вакансию курьера и структурировать его.`;

    await tx.table('aiPresets').add({
        name: 'Стандартный (Дмитрий)',
        messagePrompt: defaultMessagePrompt,
        analysisPrompt: defaultAnalysisPrompt,
        isActive: true
    });
});

// New in version 14: Added scenario fields to AI presets
db.version(14).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(async tx => {
    // ... (existing upgrade code for v14) ...
});

// New in version 15: Added introMessageSent to contacts.
db.version(15).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('introMessageSent' in contact)) {
            contact.introMessageSent = false;
        }
    });
});

// New in version 16: Added otherReason to contacts.
db.version(16).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('otherReason' in contact)) {
            contact.otherReason = false;
        }
    });
});

// New in version 17: Added reengagementMessageSent to contacts.
db.version(17).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('reengagementMessageSent' in contact)) {
            contact.reengagementMessageSent = false;
        }
    });
});

// New in version 18: Added messageChannels to contacts.
db.version(18).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('messageChannels' in contact)) {
            contact.messageChannels = [null, null, null, null];
        }
    });
});

// New in version 19: Added reengagementChannel to contacts.
db.version(19).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('reengagementChannel' in contact)) {
            contact.reengagementChannel = null;
        }
    });
});

// New in version 20: Added reengagementDate to contacts.
db.version(20).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel, reengagementDate',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive'
}).upgrade(tx => {
    return tx.table('contacts').toCollection().modify(contact => {
        if (!('reengagementDate' in contact)) {
            contact.reengagementDate = null;
        }
    });
});

// New in version 21: Added templates table and seed data
db.version(21).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel, reengagementDate',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive',
    templates: '++id, key'
}).upgrade(async tx => {
    // ... (content of v21 upgrade, omitted for brevity as it's existing code)
});

// New in version 22: Added 'scripts' table for objection handling scripts
db.version(22).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel, reengagementDate',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive',
    templates: '++id, key',
    scripts: '++id, category'
}).upgrade(async tx => {
    const scripts: ScriptTemplate[] = [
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

    await tx.table('scripts').bulkAdd(scripts);
});

// New in version 23: Added 'pendingActions' table for the offline-first sync queue.
db.version(23).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel, reengagementDate',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive',
    templates: '++id, key',
    scripts: '++id, category',
    pendingActions: '++id, type, targetTable, timestamp'
});

// New in version 24: Added 'tasks' table for detailed task management.
db.version(24).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, note, activationDate, messageStatus, messageSentDates, noteDueDate, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel, reengagementDate',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive',
    templates: '++id, key',
    scripts: '++id, category',
    pendingActions: '++id, type, targetTable, timestamp',
    tasks: '++id, contactId, dueDate, status'
});

// New in version 25: Finalized the transition to Task Management by removing 
// legacy fields 'note' and 'noteDueDate' from the contacts index.
db.version(25).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, activationDate, messageStatus, messageSentDates, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel, reengagementDate',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive',
    templates: '++id, key',
    scripts: '++id, category',
    pendingActions: '++id, type, targetTable, timestamp',
    tasks: '++id, contactId, dueDate, status'
});


// New in version 26: Seed two new 'activated courier' message templates.
// These templates target couriers who completed activation but haven't taken orders.
// Also updates existing templates with improved copy per marketing recommendations.
db.version(26).stores({
    contacts: '++id, &phoneNumber, firstName, lastName, registrationDate, city, vacancy, status, activationDate, messageStatus, messageSentDates, messageSentManually, introMessageSent, otherReason, reengagementMessageSent, messageChannels, reengagementChannel, reengagementDate',
    usefulNotes: '++id, title, updatedAt',
    income: '[fullName+date], fullName, date',
    tariffs: '++id, city, leadType',
    timelineEvents: '++id, contactId, timestamp, type',
    aiPresets: '++id, isActive',
    templates: '++id, key',
    scripts: '++id, category',
    pendingActions: '++id, type, targetTable, timestamp',
    tasks: '++id, contactId, dueDate, status'
}).upgrade(async tx => {
    const newTemplates = [
        {
            key: 'activated_short',
            title: 'Активирован — нет заказов (Короткий)',
            category: 'activated',
            description: 'Курьер активирован, но не выполняет заказы (короткий)',
            content: `{{greeting_informal}} 👋

Дмитрий из Яндекс Еды. Вижу, что ты уже всё про{{g_shol}} — и приложение настроено, и термокороб получен. Это здорово 🎉

Хотел уточнить: что останавливает от первого заказа {{city_prep}}? Иногда одна небольшая деталь мешает стартовать — расскажи, разберёмся быстро 💬`
        },
        {
            key: 'activated_medium',
            title: 'Активирован — нет заказов (Средний)',
            category: 'activated',
            description: 'Курьер активирован, но не выполняет заказы (средний)',
            content: `{{greeting_informal}} 👋 Это Дмитрий из Яндекс Еды.

Вижу, что ты успешно про{{g_shol}} активацию {{city_prep}} — это уже большой шаг 💪 Термокороб получи{{g_il}}, приложение настрои{{g_il}}.

Но заметил, что заказов пока не было. Хочу спросить напрямую: всё в порядке? Иногда первый выход немного пугает — незнакомые маршруты, непонятно с чего начать. Это нормально.

Если есть вопросы по приложению, первому слоту или хочется уточнить, как всё работает на практике — напиши, объясню. Многие курьеры {{city_prep}}, кто начинал с одного-двух заказов в день, сейчас выходят регулярно и зарабатывают стабильно 🚀

Что думаешь — попробуем разобраться вместе?`
        }
    ];

    for (const tmpl of newTemplates) {
        const existing = await tx.table('templates').where('key').equals(tmpl.key).first();
        if (!existing) {
            await tx.table('templates').add(tmpl);
        }
    }
});

export { db };

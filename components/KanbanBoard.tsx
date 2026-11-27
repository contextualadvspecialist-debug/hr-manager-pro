
import React, { useMemo, useState } from 'react';
import type { Contact } from '../types';
import { NeumorphicButton } from './NeumorphicButton';
import { EditIcon, FlagIcon, ChevronLeftIcon, ChevronRightIcon, MessageCircleIcon, UserIcon, MapPinIcon, TagIcon } from './icons';
import { endOfMonth, isWithinInterval, isValid, format, addMonths } from 'date-fns';
import { ru } from 'date-fns/locale/ru';
import { motion } from 'framer-motion';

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

interface KanbanBoardProps {
    contacts: Contact[];
    onUpdateContact: (contact: Contact) => Promise<void>;
    onEditContact: (contact: Contact) => void;
}

type KanbanStatus = 'Создан' | 'Приглашен в ХАБ' | 'Активный';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

const KanbanCard: React.FC<{
    contact: Contact;
    onEdit: (contact: Contact) => void;
}> = ({ contact, onEdit }) => {
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
        if (contact.id) {
            e.dataTransfer.setData('contactId', contact.id.toString());
            e.dataTransfer.effectAllowed = 'move';
        }
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return '';
        try {
            const date = parseISO(dateString);
            return isValid(date) ? format(date, 'd MMM', { locale: ru }) : dateString;
        } catch {
            return dateString;
        }
    };

    const handleWhatsAppClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!contact.phoneNumber) return;
        let digits = contact.phoneNumber.replace(/\D/g, '');
        if (digits.startsWith('8') && digits.length === 11) {
            digits = '7' + digits.slice(1);
        }
        if (digits.length >= 10) {
            // Use web.whatsapp.com
            const whatsAppUrl = `https://web.whatsapp.com/send?phone=${digits}&text`;
            window.open(whatsAppUrl, '_blank', 'noopener,noreferrer');
        }
    };

    const firstName = contact.firstName && contact.firstName !== '-' && contact.firstName !== 'undefined' ? contact.firstName : 'Без';
    const lastName = contact.lastName && contact.lastName !== '-' && contact.lastName !== 'undefined' ? contact.lastName : 'имени';
    const fullName = `${firstName} ${lastName}`.trim();
    const initials = (firstName[0] || '') + (lastName[0] || '');

    // Calculate Message Progress
    const messageStatuses = contact.messageStatus || ['pending', 'pending', 'pending', 'pending'];
    
    return (
        <div
            draggable
            onDragStart={handleDragStart}
            className="bg-base p-4 rounded-2xl shadow-neumorphic cursor-grab active:cursor-grabbing mb-4 hover:-translate-y-1 transition-transform duration-300 group relative border border-transparent hover:border-border-color/50"
        >
            {/* Header: Avatar + Name + Date */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-full bg-base shadow-neumorphic-inset flex items-center justify-center text-accent font-bold text-sm flex-shrink-0">
                        {initials.toUpperCase()}
                    </div>
                    <div className="flex flex-col overflow-hidden">
                        <span className="font-bold text-text-primary truncate text-sm" title={fullName}>{fullName}</span>
                        <span className="text-xs text-text-secondary">{formatDate(contact.registrationDate)}</span>
                    </div>
                </div>
                {/* Icons indicating problems/state */}
                <div className="flex gap-1">
                    {/* Legacy note indicator removed */}
                    {contact.changedMind && <div className="text-error p-1 bg-base rounded-full shadow-neumorphic-inset font-bold text-[10px] px-2">Отказ</div>}
                </div>
            </div>

            {/* Body: Metadata Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
                 <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-base shadow-neumorphic-inset-sm text-[10px] text-text-secondary max-w-full truncate">
                    <MapPinIcon size={10} className="flex-shrink-0" />
                    <span className="truncate">{contact.city || 'Город не указан'}</span>
                 </div>
                 <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-base shadow-neumorphic-inset-sm text-[10px] text-text-secondary max-w-full truncate">
                    <TagIcon size={10} className="flex-shrink-0" />
                    <span className="truncate">{contact.vacancy || 'Вакансия не указана'}</span>
                 </div>
            </div>

            {/* Footer: Message Progress & Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-border-color/50">
                {/* Message Progress Dots */}
                <div className="flex gap-1.5" title="Статус отправки сообщений">
                    {messageStatuses.map((status, idx) => (
                        <div 
                            key={idx} 
                            className={`w-2.5 h-2.5 rounded-full transition-colors ${status === 'sent' ? 'bg-success shadow-[0_0_5px_rgba(0,200,83,0.5)]' : 'bg-border-color shadow-inner'}`}
                        ></div>
                    ))}
                </div>

                {/* Hover Actions */}
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute right-3 bottom-3 bg-base pl-2">
                     <NeumorphicButton shape="circle" className="!p-1.5 !w-8 !h-8 !text-success" onClick={handleWhatsAppClick} title="WhatsApp Web">
                        <MessageCircleIcon size={14} />
                    </NeumorphicButton>
                    <NeumorphicButton shape="circle" className="!p-1.5 !w-8 !h-8" onClick={() => onEdit(contact)} title="Редактировать">
                        <EditIcon size={14} />
                    </NeumorphicButton>
                </div>
            </div>
        </div>
    );
};

const KanbanColumn: React.FC<{
    title: string;
    status: KanbanStatus;
    contacts: Contact[];
    totalContacts: number;
    onDrop: (e: React.DragEvent<HTMLDivElement>, status: KanbanStatus) => void;
    onEditContact: (contact: Contact) => void;
}> = ({ title, status, contacts, totalContacts, onDrop, onEditContact }) => {
    const [isDraggingOver, setIsDraggingOver] = useState(false);

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingOver(true);
    };

    const handleDragLeave = () => {
        setIsDraggingOver(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingOver(false);
        onDrop(e, status);
    };

    const statusColorClass = 
        status === 'Активный' ? 'text-success' : 
        status === 'Приглашен в ХАБ' ? 'text-warning' : 
        'text-text-secondary';

    return (
        <div className="flex flex-col h-full min-w-[350px] flex-1 mr-6 last:mr-0">
            <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-3">
                     <div className={`w-3 h-3 rounded-full ${status === 'Активный' ? 'bg-success' : status === 'Приглашен в ХАБ' ? 'bg-warning' : 'bg-text-secondary'}`}></div>
                     <h3 className={`font-bold text-lg ${statusColorClass}`}>{title}</h3>
                </div>
                <span className="bg-base shadow-neumorphic-inset px-3 py-1 rounded-full text-xs font-bold text-text-secondary">
                    {contacts.length}
                </span>
            </div>
            
            {/* Track (Inset Container) */}
            <div 
                className={`flex-grow bg-base shadow-neumorphic-inset rounded-3xl p-4 overflow-y-auto custom-scrollbar transition-colors duration-300 ${isDraggingOver ? 'bg-shadow-dark/50' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                 {contacts.length > 0 ? (
                    <motion.div 
                        className="space-y-4 pb-4"
                        variants={containerVariants}
                        initial="hidden"
                        animate="show"
                    >
                        {contacts.map(contact => (
                            <motion.div key={contact.id} variants={itemVariants}>
                                <KanbanCard contact={contact} onEdit={onEditContact} />
                            </motion.div>
                        ))}
                    </motion.div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-text-secondary opacity-30 select-none">
                         <div className="w-24 h-24 rounded-full border-4 border-dashed border-current mb-4"></div>
                         <p>Перетащите сюда</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ contacts, onUpdateContact, onEditContact }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
    const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

    const currentMonthStart = startOfMonth(currentDate);
    const currentMonthEnd = endOfMonth(currentDate);

    const filteredContacts = useMemo(() => {
        return contacts
            .filter(c => {
                const regDate = parseISO(c.registrationDate);
                return isValid(regDate) && isWithinInterval(regDate, { start: currentMonthStart, end: currentMonthEnd });
            })
            .sort((a, b) => {
                if (a.registrationDate > b.registrationDate) return -1;
                if (a.registrationDate < b.registrationDate) return 1;
                return (b.id || 0) - (a.id || 0);
            });
    }, [contacts, currentMonthStart, currentMonthEnd]);

    const columns: Record<KanbanStatus, Contact[]> = useMemo(() => {
        const cols: Record<KanbanStatus, Contact[]> = {
            'Создан': [],
            'Приглашен в ХАБ': [],
            'Активный': []
        };

        filteredContacts.forEach(contact => {
            const statusLower = String(contact.status).toLowerCase().trim().replace('ё', 'е');
            
            if (statusLower === 'активный') {
                cols['Активный'].push(contact);
            } else if (statusLower.includes('приглашен') && statusLower.includes('хаб')) {
                cols['Приглашен в ХАБ'].push(contact);
            } else {
                cols['Создан'].push(contact);
            }
        });

        return cols;
    }, [filteredContacts]);

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>, newStatus: KanbanStatus) => {
        const contactId = Number(e.dataTransfer.getData('contactId'));
        const contact = contacts.find(c => c.id === contactId);

        if (contact && contact.status !== newStatus) {
            await onUpdateContact({ ...contact, status: newStatus });
        }
    };
    
    const monthTitle = format(currentDate, 'LLLL yyyy', { locale: ru });
    const capitalizedMonthTitle = monthTitle.charAt(0).toUpperCase() + monthTitle.slice(1);

    return (
        <div className="h-full flex flex-col p-4 md:p-6 overflow-hidden bg-base">
            <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-4">
                     <h2 className="text-3xl font-bold text-text-primary">Канбан</h2>
                     <div className="text-sm text-text-secondary bg-base shadow-neumorphic-inset px-4 py-2 rounded-xl hidden sm:block">
                         Drag & Drop для смены статуса
                     </div>
                 </div>
                 
                 <div className="flex items-center gap-4 bg-base shadow-neumorphic rounded-2xl p-1.5">
                    <NeumorphicButton shape="circle" onClick={handlePrevMonth} className="!p-2 !w-10 !h-10">
                        <ChevronLeftIcon />
                    </NeumorphicButton>
                    <span className="text-lg font-bold text-text-primary min-w-[160px] text-center select-none">
                        {capitalizedMonthTitle}
                    </span>
                    <NeumorphicButton shape="circle" onClick={handleNextMonth} className="!p-2 !w-10 !h-10">
                        <ChevronRightIcon />
                    </NeumorphicButton>
                 </div>
            </div>
            
            <div className="flex-grow flex overflow-x-auto pb-4 custom-scrollbar px-2">
                <KanbanColumn 
                    title="Создан" 
                    status="Создан" 
                    contacts={columns['Создан']} 
                    totalContacts={filteredContacts.length}
                    onDrop={handleDrop}
                    onEditContact={onEditContact}
                />
                <KanbanColumn 
                    title="Приглашен в ХАБ" 
                    status="Приглашен в ХАБ" 
                    contacts={columns['Приглашен в ХАБ']} 
                    totalContacts={filteredContacts.length}
                    onDrop={handleDrop}
                    onEditContact={onEditContact}
                />
                <KanbanColumn 
                    title="Активный" 
                    status="Активный" 
                    contacts={columns['Активный']} 
                    totalContacts={filteredContacts.length}
                    onDrop={handleDrop}
                    onEditContact={onEditContact}
                />
            </div>
        </div>
    );
};

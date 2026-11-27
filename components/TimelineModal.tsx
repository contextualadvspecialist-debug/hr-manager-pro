
import React, { useState } from 'react';
import type { Contact, TimelineEvent } from '../types';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';
import { useTimeline } from '../hooks/useTimeline';
import { 
    CheckCircleIcon, 
    MessageCircleIcon, 
    FlagIcon, 
    ClockIcon, 
    EditIcon, 
    TrashIcon,
    SendIcon,
    XIcon
} from './icons';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale/ru';

// Local implementation to fix missing import
const parseISO = (str: string) => new Date(str);

interface TimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  contact: Contact | null;
}

const getEventIcon = (type: string) => {
    switch (type) {
        case 'status_change': return <CheckCircleIcon size={18} />;
        case 'message_sent': return <MessageCircleIcon size={18} />;
        case 'note_added': return <EditIcon size={18} />;
        case 'task_created': return <ClockIcon size={18} />;
        case 'task_completed': return <CheckCircleIcon size={18} />;
        case 'manual_log': return <FlagIcon size={18} />;
        default: return <FlagIcon size={18} />;
    }
};

const getEventColorClass = (type: string) => {
     switch (type) {
        case 'status_change': return 'text-success bg-success/10 border-success';
        case 'message_sent': return 'text-accent bg-accent/10 border-accent';
        case 'task_created': return 'text-warning bg-warning/10 border-warning';
        case 'task_completed': return 'text-success bg-success/10 border-success';
        case 'manual_log': return 'text-text-primary bg-text-primary/10 border-text-primary';
        default: return 'text-text-secondary bg-text-secondary/10 border-text-secondary';
    }
};

const TimelineItem: React.FC<{ 
    event: TimelineEvent; 
    onUpdate: (id: number, text: string) => void;
    onDelete: (id: number) => void;
}> = ({ event, onUpdate, onDelete }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editText, setEditText] = useState(event.description || '');
    
    const date = parseISO(event.timestamp);
    const formattedDate = format(date, 'dd MMM yyyy, HH:mm', { locale: ru });
    const colorClass = getEventColorClass(event.type);

    // Allow editing only for manual logs and notes
    const isEditable = event.type === 'manual_log' || event.type === 'note_added';

    const handleSave = () => {
        if (event.id) {
            onUpdate(event.id, editText);
            setIsEditing(false);
        }
    };

    const handleDelete = () => {
        if (event.id && window.confirm('Вы уверены, что хотите удалить эту запись?')) {
            onDelete(event.id);
        }
    };

    return (
        <div className="flex gap-4 relative group/item">
             {/* Vertical Line */}
            <div className="absolute left-[19px] top-8 bottom-[-32px] w-0.5 bg-border-color last:hidden"></div>

            <div className={`relative z-10 flex-shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center ${colorClass}`}>
                {getEventIcon(event.type)}
            </div>
            
            <div className="flex-grow pb-8 min-w-0">
                <div className="bg-base shadow-neumorphic-inset-sm rounded-xl p-4 relative">
                    <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-text-primary text-sm">{event.title}</h4>
                        <span className="text-xs text-text-secondary whitespace-nowrap ml-2">{formattedDate}</span>
                    </div>
                    
                    {isEditing ? (
                        <div className="mt-2">
                            <textarea 
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset mb-2"
                                rows={3}
                            />
                            <div className="flex gap-2 justify-end">
                                <NeumorphicButton onClick={() => setIsEditing(false)} className="!py-1 !px-2 text-xs">
                                    <XIcon size={14} />
                                </NeumorphicButton>
                                <NeumorphicButton onClick={handleSave} className="!py-1 !px-2 text-xs !text-success">
                                    <CheckCircleIcon size={14} />
                                </NeumorphicButton>
                            </div>
                        </div>
                    ) : (
                        <>
                            {event.description && (
                                <p className="text-sm text-text-secondary whitespace-pre-wrap break-words">{event.description}</p>
                            )}
                            {event.type === 'status_change' && event.metadata && (
                                <div className="mt-2 flex items-center gap-2 text-xs flex-wrap">
                                    <span className="line-through opacity-50">{event.metadata.oldStatus}</span>
                                    <span>→</span>
                                    <span className="font-bold text-text-primary">{event.metadata.newStatus}</span>
                                </div>
                            )}
                            
                            {isEditable && (
                                <div className="absolute top-2 right-2 opacity-0 group-hover/item:opacity-100 transition-opacity flex gap-1 bg-base/80 rounded-lg p-1">
                                    <button 
                                        onClick={() => setIsEditing(true)} 
                                        className="p-1 text-text-secondary hover:text-accent transition-colors"
                                        title="Редактировать"
                                    >
                                        <EditIcon size={14} />
                                    </button>
                                    <button 
                                        onClick={handleDelete} 
                                        className="p-1 text-text-secondary hover:text-error transition-colors"
                                        title="Удалить"
                                    >
                                        <TrashIcon size={14} />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export const TimelineModal: React.FC<TimelineModalProps> = ({ isOpen, onClose, contact }) => {
    const { useContactTimeline, addManualLog, updateEvent, deleteEvent } = useTimeline();
    const events = useContactTimeline(contact?.id);
    const [newLogText, setNewLogText] = useState('');

    if (!contact) return null;

    const handleAddLog = async () => {
        if (!newLogText.trim() || !contact.id) return;
        await addManualLog(contact.id, newLogText);
        setNewLogText('');
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`История: ${contact.firstName} ${contact.lastName} (${contact.city})`} size="large">
            <div className="flex flex-col h-[60vh]">
                {/* Input Area */}
                <div className="flex-shrink-0 mb-6">
                    <div className="flex gap-2">
                        <input 
                            type="text" 
                            value={newLogText}
                            onChange={(e) => setNewLogText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddLog()}
                            placeholder="Добавить заметку в историю..."
                            className="flex-grow px-4 py-3 rounded-xl bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset"
                        />
                        <NeumorphicButton onClick={handleAddLog} disabled={!newLogText.trim()} className="!px-4">
                            <SendIcon size={20} />
                        </NeumorphicButton>
                    </div>
                </div>

                {/* Timeline List */}
                <div className="flex-grow overflow-y-auto custom-scrollbar pr-2">
                    {events && events.length > 0 ? (
                        events.map(event => (
                            <TimelineItem 
                                key={event.id} 
                                event={event} 
                                onUpdate={updateEvent}
                                onDelete={deleteEvent}
                            />
                        ))
                    ) : (
                        <div className="text-center text-text-secondary py-12">
                            История пуста. События будут появляться здесь автоматически.
                        </div>
                    )}
                </div>

                <div className="flex justify-end pt-4 mt-4 border-t border-border-color">
                    <NeumorphicButton onClick={onClose} className="font-bold">
                        Закрыть
                    </NeumorphicButton>
                </div>
            </div>
        </Modal>
    );
};
export default TimelineModal;

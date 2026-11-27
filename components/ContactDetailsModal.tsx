
import React from 'react';
import type { Contact } from '../types';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';
import { 
    UserIcon, 
    SmartphoneIcon, 
    MapPinIcon, 
    CalendarIcon, 
    TagIcon, 
    MessageCircleIcon,
    WhatsAppIcon,
    TelegramIcon,
    MailIcon,
    MaxIcon,
    CheckIcon,
    PlusIcon,
    EditIcon,
    CheckCircleIcon,
    ListIcon
} from './icons';
import { useTasks } from '../hooks/useTasks';
import TaskModal from './TaskModal';
import { Task } from '../types';

interface ContactDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  contact: Contact | null;
}

const formatDate = (isoString: string | undefined) => {
    if (!isoString) return 'Не указана';
    try {
        return new Date(isoString).toLocaleDateString('ru-RU', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } catch {
        return isoString;
    }
};

const formatDateTime = (isoString: string | null | undefined) => {
    if (!isoString) return '-';
    try {
        return new Date(isoString).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return '-';
    }
};

const InfoBlock: React.FC<{ label: string; value: string | React.ReactNode; icon?: React.ReactNode }> = ({ label, value, icon }) => (
    <div className="bg-base shadow-neumorphic-inset rounded-xl p-3 flex items-center gap-3 w-full">
        {icon && <div className="text-text-secondary opacity-70">{icon}</div>}
        <div className="flex flex-col overflow-hidden">
            <span className="text-[10px] text-text-secondary uppercase font-bold tracking-wider">{label}</span>
            <span className="text-sm font-medium text-text-primary truncate" title={typeof value === 'string' ? value : ''}>
                {value || '-'}
            </span>
        </div>
    </div>
);

export const ContactDetailsModal: React.FC<ContactDetailsModalProps> = ({ isOpen, onClose, contact }) => {
  const { tasksByContact, toggleTaskStatus } = useTasks();
  const [isTaskModalOpen, setIsTaskModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | undefined>();

  if (!contact) return null;

  const contactTasks = tasksByContact[contact.id!] || [];
  const pendingTasks = contactTasks.filter(t => t.status === 'pending');
  const completedTasks = contactTasks.filter(t => t.status === 'completed');

  const fullName = `${contact.firstName || ''} ${contact.lastName || ''}`.trim() || 'Без имени';
  
  const getStatusColor = (status: string) => {
      const s = status.toLowerCase();
      if (s === 'активный') return 'text-success bg-success/10 border-success/20';
      if (s.includes('приглашен')) return 'text-warning bg-warning/10 border-warning/20';
      return 'text-text-secondary bg-text-secondary/10 border-text-secondary/20';
  };

  const messageLabels = ['Приветствие', 'Напоминание 1', 'Напоминание 2', 'Финальное'];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Карточка кандидата">
      <div className="space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col items-center justify-center pb-4 border-b border-border-color">
            <div className="w-20 h-20 rounded-full bg-base shadow-neumorphic flex items-center justify-center mb-3 text-2xl font-bold text-accent">
                {fullName.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-xl font-bold text-text-primary mb-1">{fullName}</h2>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(contact.status)}`}>
                {contact.status}
            </span>
        </div>

        {/* Main Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InfoBlock 
                label="Телефон" 
                value={contact.phoneNumber} 
                icon={<SmartphoneIcon size={18} />} 
            />
            <InfoBlock 
                label="Дата рождения" 
                value={formatDate(contact.birthDate)} 
                icon={<CalendarIcon size={18} />} 
            />
            <InfoBlock 
                label="Город" 
                value={contact.city} 
                icon={<MapPinIcon size={18} />} 
            />
            <InfoBlock 
                label="Вакансия" 
                value={contact.vacancy} 
                icon={<TagIcon size={18} />} 
            />
            <InfoBlock 
                label="Дата регистрации" 
                value={formatDate(contact.registrationDate)} 
                icon={<UserIcon size={18} />} 
            />
             <InfoBlock 
                label="Активация" 
                value={contact.activationDate ? formatDate(contact.activationDate) : 'Не активирован'} 
                icon={<CheckIcon size={18} />} 
            />
        </div>

        {/* Message History Section */}
        <div>
            <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
                <MessageCircleIcon size={16} className="text-accent" />
                История сообщений
            </h3>
            <div className="bg-base shadow-neumorphic-inset rounded-xl overflow-hidden">
                <div className="grid grid-cols-4 text-[10px] font-bold text-text-secondary bg-shadow-light/50 border-b border-border-color">
                    <div className="p-3">Этап</div>
                    <div className="p-3 text-center">Статус</div>
                    <div className="p-3 text-center">Канал</div>
                    <div className="p-3 text-right">Время</div>
                </div>
                {messageLabels.map((label, index) => {
                    const status = contact.messageStatus?.[index] || 'pending';
                    const isSent = status === 'sent';
                    const date = contact.messageSentDates?.[index];
                    const channel = contact.messageChannels?.[index];
                    
                    return (
                        <div key={index} className="grid grid-cols-4 text-xs border-b border-border-color last:border-0 hover:bg-shadow-light/30 transition-colors">
                            <div className="p-3 font-medium text-text-primary flex items-center">{label}</div>
                            <div className="p-3 flex justify-center items-center">
                                {isSent ? (
                                    <span className="text-success font-bold flex items-center gap-1">
                                        <CheckIcon size={12} /> Отпр.
                                    </span>
                                ) : (
                                    <span className="text-text-secondary opacity-50">Ожидание</span>
                                )}
                            </div>
                            <div className="p-3 flex justify-center items-center gap-2">
                                {isSent && (
                                    <>
                                        {(channel === 'wa' || channel === 'both' || !channel) && <WhatsAppIcon size={14} className={channel === 'both' || channel === 'wa' ? "text-success" : "text-text-secondary opacity-50"} />}
                                        {(channel === 'tg' || channel === 'both') && <TelegramIcon size={14} className="text-blue-500" />}
                                        {channel === 'sms' && <MailIcon size={14} className="text-text-primary"/>}
                                        {channel === 'max' && <MaxIcon size={14} className="text-purple-500"/>}
                                    </>
                                )}
                            </div>
                            <div className="p-3 text-right text-text-secondary">
                                {isSent ? formatDateTime(date) : '-'}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

        {/* Tasks Section */}
        <div>
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                    <ListIcon size={16} className="text-accent" />
                    Задачи по кандидату
                </h3>
                <button 
                    onClick={() => { setEditingTask(undefined); setIsTaskModalOpen(true); }}
                    className="p-1.5 rounded-full bg-base shadow-neumorphic text-accent hover:scale-110 transition-transform"
                    title="Добавить задачу"
                >
                    <PlusIcon size={16} />
                </button>
            </div>
            
            <div className="space-y-3">
                {pendingTasks.length > 0 ? (
                    pendingTasks.map(task => (
                        <div key={task.id} className="bg-base shadow-neumorphic-inset rounded-xl p-3 flex justify-between items-center gap-3">
                            <div className="flex flex-col min-w-0">
                                <span className="text-sm font-bold text-text-primary truncate">{task.title}</span>
                                {task.dueDate && (
                                    <span className="text-[10px] text-text-secondary">До: {formatDate(task.dueDate)}</span>
                                )}
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <button 
                                    onClick={() => { setEditingTask(task); setIsTaskModalOpen(true); }}
                                    className="p-1.5 rounded-full hover:bg-shadow-light/50 text-text-secondary"
                                >
                                    <EditIcon size={14} />
                                </button>
                                <button 
                                    onClick={() => toggleTaskStatus(task.id!)}
                                    className="p-1.5 rounded-full hover:bg-success/10 text-success"
                                >
                                    <CheckCircleIcon size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="bg-base shadow-neumorphic-inset rounded-xl p-4 text-center text-xs text-text-secondary">
                        Нет активных задач
                    </div>
                )}

                {completedTasks.length > 0 && (
                    <div className="pt-2">
                         <details className="group">
                            <summary className="text-[10px] font-bold text-text-secondary cursor-pointer hover:text-accent transition-colors flex items-center gap-1 list-none">
                                <span className="group-open:rotate-90 transition-transform">▶</span>
                                Завершенные ({completedTasks.length})
                            </summary>
                            <div className="mt-2 space-y-2 pl-2 border-l border-border-color">
                                {completedTasks.map(task => (
                                    <div key={task.id} className="flex justify-between items-center gap-2 opacity-60">
                                        <span className="text-xs line-through text-text-secondary truncate">{task.title}</span>
                                        <button 
                                            onClick={() => toggleTaskStatus(task.id!)}
                                            className="p-1 rounded-full text-success"
                                        >
                                            <CheckCircleIcon size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                         </details>
                    </div>
                )}
            </div>
        </div>

        <TaskModal 
            isOpen={isTaskModalOpen}
            onClose={() => {
                setIsTaskModalOpen(false);
                setEditingTask(undefined);
            }}
            task={editingTask}
            initialContactId={contact.id}
        />

        <div className="flex justify-end pt-2">
            <NeumorphicButton onClick={onClose} className="font-bold">
                Закрыть
            </NeumorphicButton>
        </div>
      </div>
    </Modal>
  );
};

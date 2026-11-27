
import React, { useState, useEffect } from 'react';
import type { Contact, SortConfig } from '../types';
import { EditIcon, ChevronUpIcon, ChevronDownIcon, FlagIcon, TrashIcon, ClockIcon, CheckIcon, MessageCircleIcon, MoreVerticalIcon, RefreshCwIcon, WhatsAppIcon, TelegramIcon, MailIcon, MaxIcon, ZapIcon } from './icons';
import { NeumorphicButton } from './NeumorphicButton';
import { motion } from 'framer-motion';

interface DataTableProps {
  contacts: Contact[];
  onEdit: (contact: Contact) => void;
  onDeleteRequest: (contact: Contact) => void;
  sortConfig: SortConfig;
  setSortConfig: (config: SortConfig) => void;
  onShowTasks: (contact: Contact) => void;
  onGenerateMessage: (contact: Contact, messageIndex: number) => void;
  tasksByContact?: Record<number, any[]>;
  onShowTimeline: (contact: Contact) => void;
  onSendIntro: (contact: Contact) => void; 
  onShowReengagement: (contact: Contact) => void;
  onSendActivated: (contact: Contact) => void;
  onRestartFunnel: (contact: Contact) => void;
  onViewContact: (contact: Contact) => void;
  rowDensity: 'compact' | 'comfortable';
}

const headers: { key: keyof Contact | 'actions'; label: string; sortable: boolean; }[] = [
    { key: 'firstName', label: 'Имя, Фамилия', sortable: false },
    { key: 'message', label: 'Сообщения', sortable: false },
    { key: 'phoneNumber', label: 'Телефон', sortable: false },
    { key: 'registrationDate', label: 'Дата', sortable: true },
    { key: 'city', label: 'Город', sortable: false },
    { key: 'vacancy', label: 'Вакансия', sortable: false },
    { key: 'status', label: 'Статус', sortable: false },
    { key: 'actions', label: 'Действия', sortable: false },
];

const formatDate = (dateString: string): string => {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
    return dateString;
  }
  const [year, month, day] = dateString.split('-');
  return `${day}.${month}.${year}`;
};

const formatDateTime = (isoString: string | null | undefined): string => {
    if (!isoString) return '';
    try {
        const date = new Date(isoString);
        return date.toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        }).replace(',', '');
    } catch {
        return '';
    }
};

// Helper to clean phone number for links
const getCleanPhone = (phone: string | undefined) => {
    if (!phone) return '';
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('8') && digits.length === 11) {
        digits = '7' + digits.slice(1);
    }
    return digits;
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, x: -10 },
  show: { opacity: 1, x: 0 }
};

export const DataTable: React.FC<DataTableProps> = ({ 
    contacts, 
    onEdit, 
    onDeleteRequest, 
    sortConfig, 
    setSortConfig, 
    onShowTasks, 
    onGenerateMessage, 
    onShowTimeline, 
    onSendIntro,
    onShowReengagement,
    onSendActivated,
    onRestartFunnel,
    onViewContact,
    rowDensity,
    tasksByContact = {}
}) => {
  const [now, setNow] = useState(new Date());
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000); 
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (openMenuId !== null && !target.closest('.action-menu-trigger') && !target.closest('.action-menu-dropdown')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openMenuId]);
  
  const requestSort = (key: keyof Contact) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: keyof Contact) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <span className="opacity-20"><ChevronUpIcon /></span>;
    }
    if (sortConfig.direction === 'ascending') {
      return <ChevronUpIcon />;
    }
    return <ChevronDownIcon />;
  };

  const getStatusStyle = (status: string): string => {
    const isCompact = rowDensity === 'compact';
    const neumorphicClasses = `inline-block ${isCompact ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'} font-semibold rounded-lg whitespace-nowrap shadow-neumorphic-inset-sm`;
    const flatClasses = `inline-block ${isCompact ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'} font-semibold rounded-lg whitespace-nowrap`;
    const lowerStatus = String(status).toLowerCase();

    if (lowerStatus === 'активный') {
        return `${flatClasses} bg-success text-badge-text`;
    }
    if (lowerStatus === 'приглашен в хаб') {
      return `${flatClasses} bg-warning text-badge-text`;
    }
    if (lowerStatus === 'создан') {
        return `${neumorphicClasses} bg-base text-text-primary`;
    }
    if (lowerStatus === 'вернулся') {
        return `${flatClasses} bg-violet-500 text-white`;
    }
    
    return `${neumorphicClasses} bg-base text-text-secondary`;
  };

  const handleQuickIntro = (contact: Contact) => {
      const digits = getCleanPhone(contact.phoneNumber);
      if (!digits) return;
      
      const rawName = contact.firstName;
      const hasName = rawName && rawName.trim() !== '' && rawName !== '-' && rawName.toLowerCase() !== 'undefined';
      const greeting = hasName ? `Здравствуйте, ${rawName}!` : `Здравствуйте!`;

      const text = `${greeting} Это Дмитрий, рекрутер сервиса Яндекс Еда. Пожалуйста, ответьте на это сообщение, чтобы мы могли начать диалог.`;
      const encodedText = encodeURIComponent(text);
      const whatsAppUrl = `https://web.whatsapp.com/send?phone=${digits}&text=${encodedText}`;
      
      window.open(whatsAppUrl, '_blank', 'noopener,noreferrer');
      onSendIntro(contact);
  };

  const toggleMenu = (e: React.MouseEvent, id: number) => {
      e.stopPropagation();
      setOpenMenuId(openMenuId === id ? null : id);
  };

  const cellPadding = rowDensity === 'compact' ? 'px-4 py-2' : 'px-6 py-4';
  const textSize = rowDensity === 'compact' ? 'text-xs' : 'text-sm';
  const headerPadding = rowDensity === 'compact' ? 'px-2 py-2' : 'px-3 py-3';

  return (
    <div className="overflow-auto custom-scrollbar flex-grow min-h-0">
      <table className={`w-full text-left text-text-secondary min-w-[1024px] ${textSize}`}>
        <thead className={`text-xs text-text-primary uppercase bg-base sticky top-0 z-20`}>
          <tr>
            {headers.map(({ key, label, sortable }) => (
              <th key={key} scope="col" className={`${headerPadding} bg-base align-middle`}>
                <div 
                    className={`
                        flex items-center bg-base rounded-xl shadow-neumorphic-inset transition-all duration-200 select-none border border-transparent
                        ${rowDensity === 'compact' ? 'px-3 py-2' : 'px-4 py-3'}
                        ${sortable ? 'cursor-pointer hover:text-accent-hover active:scale-[0.98]' : ''}
                    `}
                    onClick={() => sortable && requestSort(key as keyof Contact)}
                >
                    {key === 'firstName' ? (
                      <div className="flex items-center gap-3">
                        <div className={`invisible flex-shrink-0 ${rowDensity === 'compact' ? 'w-8' : 'w-9'}`} aria-hidden="true" />
                        <span className="font-bold">{label}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 w-full">
                        <span className="font-bold">{label}</span>
                        {sortable && (
                             <span className="text-text-secondary opacity-70">
                                {getSortIcon(key as keyof Contact)}
                             </span>
                        )}
                      </div>
                    )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <motion.tbody
            variants={containerVariants}
            initial="hidden"
            animate="show"
        >
          {contacts && contacts.length > 0 ? (
            contacts.map((contact) => {
                // Determine used channels including SMS and Max
                const channels = contact.messageChannels || [];
                const hasWa = channels.some(ch => ch === 'wa' || ch === 'both');
                const hasTg = channels.some(ch => ch === 'tg' || ch === 'both');
                const hasSms = channels.some(ch => ch === 'sms');
                const hasMax = channels.some(ch => ch === 'max');
                
                const cleanPhone = getCleanPhone(contact.phoneNumber);
                const isPhoneValid = cleanPhone.length >= 10;

                const waLink = `https://web.whatsapp.com/send?phone=${cleanPhone}&text`;
                const tgLink = `https://t.me/+${cleanPhone}`;
                const smsLink = `sms:${cleanPhone}`;

                return (
                  <motion.tr 
                    key={contact.id} 
                    variants={itemVariants}
                    className="bg-base border-b border-border-color hover:bg-shadow-light transition-colors relative"
                  >
                    <td className={`${cellPadding} whitespace-nowrap`}>
                      <div className="flex items-center gap-3">
                         {(() => {
                            const contactTasks = contact.id ? tasksByContact[contact.id] || [] : [];
                            const hasTasks = contactTasks.length > 0;
                            const hasPendingTasks = contactTasks.some(t => t.status === 'pending');
                            
                            return (
                                <NeumorphicButton 
                                    shape="circle" 
                                    className={`!p-2 transition-colors ${hasPendingTasks ? 'text-warning hover:text-yellow-400' : hasTasks ? 'text-success hover:text-green-400' : 'text-text-secondary hover:text-text-primary'} ${rowDensity === 'compact' ? '!w-8 !h-8' : ''}`} 
                                    onClick={() => onShowTasks(contact)} 
                                    title={hasTasks ? "Управление задачами" : "Добавить задачу"}
                                    aria-label={hasTasks ? "Управление задачами" : "Добавить задачу"}
                                >
                                    <FlagIcon size={rowDensity === 'compact' ? 16 : 20} filled={hasTasks} />
                                </NeumorphicButton>
                            );
                         })()}
                        
                        <button
                            onClick={() => onViewContact(contact)}
                            className={`inline-block rounded-lg bg-base shadow-neumorphic-inset-sm text-text-primary hover:text-accent transition-colors font-semibold cursor-pointer text-left ${rowDensity === 'compact' ? 'px-2 py-0.5' : 'px-3 py-1'}`}
                            title="Открыть карточку кандидата"
                        >
                          {(() => {
                            const f = contact.firstName && contact.firstName !== '-' && contact.firstName !== 'undefined' ? contact.firstName : '';
                            const l = contact.lastName && contact.lastName !== '-' && contact.lastName !== 'undefined' ? contact.lastName : '';
                            const fullName = `${f} ${l}`.trim();
                            return fullName || 'Без имени';
                          })()}
                        </button>
                        
                        {/* Channel Indicators */}
                        <div className="flex items-center gap-1 ml-1">
                            {hasWa && (
                                isPhoneValid ? (
                                    <a href={waLink} target="_blank" rel="noopener noreferrer" className="text-success hover:scale-110 transition-transform cursor-pointer" title="Перейти в WhatsApp"><WhatsAppIcon size={18} /></a>
                                ) : <div className="text-success opacity-50 cursor-not-allowed"><WhatsAppIcon size={18} /></div>
                            )}
                            {hasTg && (
                                isPhoneValid ? (
                                    <a href={tgLink} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:scale-110 transition-transform cursor-pointer" title="Перейти в Telegram"><TelegramIcon size={18} /></a>
                                ) : <div className="text-blue-500 opacity-50 cursor-not-allowed"><TelegramIcon size={18} /></div>
                            )}
                            {hasSms && (
                                isPhoneValid ? (
                                    <a href={smsLink} className="text-text-primary hover:scale-110 transition-transform cursor-pointer" title="Написать SMS"><MailIcon size={18} /></a>
                                ) : <div className="text-text-primary opacity-50 cursor-not-allowed"><MailIcon size={18} /></div>
                            )}
                            {hasMax && (
                                <div className="text-purple-500 cursor-help" title="Отправлено через Max"><MaxIcon size={18} /></div>
                            )}
                        </div>
                      </div>
                    </td>
                    <td className={cellPadding}>
                      {contact.changedMind ? (
                        <div className={`rounded-lg bg-base shadow-neumorphic-inset-sm text-center whitespace-nowrap ${rowDensity === 'compact' ? 'px-2 py-0.5' : 'px-3 py-1'}`} title="Кандидат передумал">
                          <span className="text-error font-semibold text-xs">Передумал</span>
                        </div>
                      ) : contact.otherReason ? (
                        <div className={`rounded-lg bg-base shadow-neumorphic-inset-sm text-center whitespace-nowrap ${rowDensity === 'compact' ? 'px-2 py-0.5' : 'px-3 py-1'}`} title="Другие причины отказа">
                          <span className="text-warning font-semibold text-xs">Другие причины</span>
                        </div>
                      ) : (
                        <div className={`flex items-center bg-base shadow-neumorphic-inset rounded-full w-max gap-0 ${rowDensity === 'compact' ? 'px-2 py-1' : 'px-3 py-2'}`}>
                          {[0, 1, 2, 3].map((index) => {
                            const status = contact.messageStatus?.[index] || 'pending';
                            const lowerContactStatus = String(contact.status).toLowerCase();
                            
                            let title = "Действие недоступно";
                            let shouldBlink = false;
                            let isClickable = false;
    
                            const prevMessagesSent = (i: number) => {
                              if (i === 0) return true;
                              return contact.messageStatus?.slice(0, i).every(s => s === 'sent') ?? false;
                            };
    
                            const isSent = status === 'sent';
                            const isCurrent = !isSent && prevMessagesSent(index) && (lowerContactStatus === 'создан' || lowerContactStatus === 'приглашен в хаб' || lowerContactStatus === 'вернулся');
                            const isFuture = !isSent && !isCurrent;
    
                            if (isSent) {
                              const sentDate = contact.messageSentDates?.[index];
                              title = sentDate 
                                ? `Сообщение отправлено (${formatDateTime(sentDate)})` 
                                : `Сообщение отправлено (дата не указана)`;
                            } else if (isCurrent) {
                                isClickable = true;
                                if (index === 0) {
                                    title = lowerContactStatus === 'создан' ? "Сгенерировать первое сообщение" : "Сгенерировать приветствие/напоминание";
                                    shouldBlink = true;
                                } else if (index === 1) {
                                    title = "Сгенерировать первое напоминание";
                                    const sentDate1 = contact.messageSentDates?.[0];
                                    shouldBlink = !!sentDate1 && (now.getTime() - new Date(sentDate1).getTime()) >= 24 * 3600 * 1000;
                                } else if (index === 2) {
                                    title = "Сгенерировать второе напоминание";
                                    const sentDate2 = contact.messageSentDates?.[1];
                                    shouldBlink = !!sentDate2 && (now.getTime() - new Date(sentDate2).getTime()) >= 24 * 3600 * 1000;
                                } else if (index === 3) {
                                    title = "Сгенерировать финальное напоминание";
                                    const sentDate3 = contact.messageSentDates?.[2];
                                    shouldBlink = !!sentDate3 && (now.getTime() - new Date(sentDate3).getTime()) >= 48 * 3600 * 1000;
                                }
                            } else {
                                title = "Сначала отправьте предыдущие сообщения";
                            }
                            
                            const sizeSent = rowDensity === 'compact' ? 'w-5 h-5' : 'w-6 h-6';
                            const sizeCurrent = rowDensity === 'compact' ? 'w-6 h-6 text-xs' : 'w-8 h-8 text-sm';
                            const sizeFuture = rowDensity === 'compact' ? 'w-4 h-4' : 'w-5 h-5';
                            const sizeDefault = rowDensity === 'compact' ? 'w-5 h-5' : 'w-6 h-6';
                            const iconSize = rowDensity === 'compact' ? 10 : 12;
                            const connectorWidth = rowDensity === 'compact' ? 'w-2 md:w-3' : 'w-3 md:w-4';
    
                            return (
                              <React.Fragment key={index}>
                                 {index > 0 && (
                                    <div className={`h-1 ${connectorWidth} rounded-full transition-colors duration-300 mx-0.5 ${
                                        contact.messageStatus?.[index - 1] === 'sent' ? 'bg-success/50' : 'bg-border-color/50'
                                    }`}></div>
                                 )}
                                 <div className="relative flex flex-col items-center justify-center">
                                     <button
                                        onClick={() => isCurrent && onGenerateMessage(contact, index)}
                                        disabled={!isCurrent}
                                        className={`
                                            rounded-full flex items-center justify-center transition-all duration-300 relative focus:outline-none flex-shrink-0 z-10
                                            ${isSent ? `${sizeSent} bg-success text-badge-text shadow-sm` : ''}
                                            ${isCurrent ? `${sizeCurrent} bg-base shadow-neumorphic text-accent font-bold` : ''}
                                            ${isFuture ? `${sizeFuture} bg-transparent border-2 border-border-color/50 text-text-secondary/30` : ''}
                                            ${shouldBlink && isCurrent ? 'animate-pulse-yellow ring-2 ring-warning/50' : ''}
                                            ${!isSent && !isCurrent && !isFuture ? sizeDefault : ''}
                                        `}
                                        title={title}
                                     >
                                        {isSent ? <CheckIcon size={iconSize} /> : <span className={isCurrent ? '' : 'text-[10px]'}>{index + 1}</span>}
                                     </button>
                                 </div>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td className={cellPadding}>
                      {isPhoneValid ? (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-text-secondary hover:text-accent hover:underline transition-colors font-medium cursor-pointer"
                          title="Написать в WhatsApp Web"
                        >
                          {contact.phoneNumber}
                        </a>
                      ) : (
                        <span className="text-text-secondary">{contact.phoneNumber}</span>
                      )}
                    </td>
                    <td className={cellPadding}>{formatDate(contact.registrationDate)}</td>
                    <td className={cellPadding}>{contact.city}</td>
                    <td className={cellPadding}>{contact.vacancy}</td>
                    <td className={cellPadding}>
                      <span className={getStatusStyle(contact.status)}>
                        {contact.status}
                      </span>
                    </td>
                    <td className={cellPadding}>
                      <div className="flex items-center gap-2 relative">
                        <NeumorphicButton 
                            shape="circle" 
                            className={`!p-2 ${contact.introMessageSent ? '!text-success' : 'text-text-primary hover:text-accent'} ${rowDensity === 'compact' ? '!w-8 !h-8' : ''}`} 
                            onClick={() => handleQuickIntro(contact)} 
                            aria-label="Быстрое приветствие" 
                            title="Отправить приветствие (WhatsApp Web)"
                        >
                            <MessageCircleIcon size={rowDensity === 'compact' ? 16 : 18} />
                        </NeumorphicButton>
                        <NeumorphicButton 
                            shape="circle" 
                            className={`!p-2 ${rowDensity === 'compact' ? '!w-8 !h-8' : ''}`} 
                            onClick={() => onEdit(contact)} 
                            aria-label="Редактировать" 
                            title="Редактировать"
                        >
                          <EditIcon size={rowDensity === 'compact' ? 16 : 20} />
                        </NeumorphicButton>
                        <NeumorphicButton 
                            shape="circle" 
                            className={`!p-2 ${contact.reengagementMessageSent ? '!text-success' : 'text-text-primary hover:text-accent'} ${rowDensity === 'compact' ? '!w-8 !h-8' : ''}`} 
                            onClick={() => onShowReengagement(contact)} 
                            aria-label="Вернуть кандидата" 
                            title="Отправить сообщение для возврата (старый кандидат)"
                        >
                          <RefreshCwIcon size={rowDensity === 'compact' ? 16 : 18} />
                        </NeumorphicButton>
                        {(() => {
                          const isActive = String(contact.status).toLowerCase() === 'активный';
                          const isSent = !!contact.activatedMessageSent;
                          return (
                            <NeumorphicButton
                              shape="circle"
                              className={`!p-2 ${rowDensity === 'compact' ? '!w-8 !h-8' : ''} ${
                                !isActive
                                  ? 'text-text-secondary opacity-30 cursor-not-allowed pointer-events-none'
                                  : isSent
                                    ? '!text-success cursor-pointer'
                                    : 'text-warning hover:text-yellow-400 cursor-pointer'
                              }`}
                              onClick={isActive ? () => onSendActivated(contact) : undefined}
                              aria-label="Написать активированному курьеру"
                              title={
                                !isActive
                                  ? 'Доступно только при статусе «Активный»'
                                  : isSent
                                    ? 'Сообщение уже отправлено (нажмите чтобы отправить повторно)'
                                    : 'Написать курьеру, который не выполнил ни одного заказа'
                              }
                              disabled={!isActive}
                            >
                              <ZapIcon size={rowDensity === 'compact' ? 16 : 18} />
                            </NeumorphicButton>
                          );
                        })()}
                        
                        <div className="relative">
                            <NeumorphicButton 
                                shape="circle" 
                                className={`!p-2 action-menu-trigger ${rowDensity === 'compact' ? '!w-8 !h-8' : ''} ${openMenuId === contact.id ? '!text-accent' : ''}`} 
                                onClick={(e) => contact.id && toggleMenu(e, contact.id)}
                                aria-label="Меню действий"
                                title="Другие действия"
                            >
                                <MoreVerticalIcon size={rowDensity === 'compact' ? 16 : 20} />
                            </NeumorphicButton>
    
                            {openMenuId === contact.id && (
                                <div className="absolute right-0 top-full mt-2 w-48 bg-base rounded-xl shadow-neumorphic border border-border-color z-50 overflow-hidden flex flex-col p-1 action-menu-dropdown animate-fade-in-up">
                                    <button 
                                        onClick={() => { onRestartFunnel(contact); setOpenMenuId(null); }} 
                                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors"
                                    >
                                        <RefreshCwIcon size={16} /> 
                                        Перезапустить воронку
                                    </button>
                                    <div className="h-px bg-border-color my-1 mx-2"></div>
                                    <button 
                                        onClick={() => { onShowTimeline(contact); setOpenMenuId(null); }} 
                                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-shadow-light rounded-lg text-sm text-text-primary text-left transition-colors"
                                    >
                                        <ClockIcon size={16} /> 
                                        История
                                    </button>
                                    <div className="h-px bg-border-color my-1 mx-2"></div>
                                    <button 
                                        onClick={() => { onDeleteRequest(contact); setOpenMenuId(null); }} 
                                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-error/10 rounded-lg text-sm text-error text-left transition-colors font-medium"
                                    >
                                        <TrashIcon size={16} /> 
                                        Удалить
                                    </button>
                                </div>
                            )}
                        </div>
                      </div>
                    </td>
                  </motion.tr>
                );
            })
          ) : (
            <tr>
              <td colSpan={headers.length} className="text-center py-8 text-text-secondary">
                Контакты не найдены.
              </td>
            </tr>
          )}
        </motion.tbody>
      </table>
    </div>
  );
};

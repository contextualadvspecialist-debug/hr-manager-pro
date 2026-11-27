
import React, { useState, useEffect } from 'react';
import type { Contact } from '../types';
import { NeumorphicButton } from './NeumorphicButton';
import { WhatsAppIcon, TelegramIcon, RefreshCwIcon, MailIcon, MaxIcon } from './icons';

interface ContactFormProps {
  onSave: (contact: Contact) => void;
  onClose: () => void;
  existingContact?: Contact | null;
}

const initialContactState: Contact = {
    firstName: '',
    lastName: '',
    phoneNumber: '',
    registrationDate: new Date().toISOString().split('T')[0],
    birthDate: '', // Initialize birthDate
    city: '',
    vacancy: 'Courier',
    status: 'Создан'
};

const InputField: React.FC<{ label: string; name: keyof Contact; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string, required?: boolean }> = 
({ label, name, value, onChange, type = 'text', required = false }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-text-secondary mb-1">
            {label} {required && <span className="text-error">*</span>}
        </label>
        <input
            type={type}
            id={name}
            name={name}
            value={value || ''}
            onChange={onChange}
            required={required}
            className="w-full px-3 py-2 rounded-lg bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset"
        />
    </div>
);

const SelectField: React.FC<{ label: string; name: keyof Contact; value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; options: string[]; required?: boolean }> =
({ label, name, value, onChange, options, required = false }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-text-secondary mb-1">
            {label} {required && <span className="text-error">*</span>}
        </label>
        <select
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            required={required}
            className="w-full px-3 py-2 rounded-lg bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset appearance-none"
        >
            {options.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
    </div>
);


const formatFullDateTime = (isoString: string | null | undefined): string => {
  if (!isoString) return 'н/д';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Неверная дата';
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).replace(',', ' в');
  } catch {
    return 'Ошибка формата';
  }
};


export const ContactForm: React.FC<ContactFormProps> = ({ onSave, onClose, existingContact }) => {
  const [contact, setContact] = useState<Contact>(initialContactState);

  useEffect(() => {
    if (existingContact) {
      setContact(existingContact);
    } else {
      setContact(initialContactState);
    }
  }, [existingContact]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setContact(prev => ({ ...prev, [name]: value }));
  };
  
  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let digits = e.target.value.replace(/\D/g, '');
    if (digits.startsWith('8')) {
      digits = '7' + digits.slice(1);
    }
    setContact(prev => ({ ...prev, phoneNumber: digits.slice(0, 11) }));
  };

  const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    
    // Mutual exclusion for "Changed Mind" and "Other Reason"
    setContact(prev => {
        const updates: Partial<Contact> = { [name]: checked };
        if (checked) {
            if (name === 'changedMind') updates.otherReason = false;
            if (name === 'otherReason') updates.changedMind = false;
        }
        return { ...prev, ...updates };
    });
  };

  const cycleChannel = (current: 'wa' | 'tg' | 'both' | 'sms' | 'max' | null | undefined) => {
      if (!current) return 'wa';
      if (current === 'wa') return 'tg';
      if (current === 'tg') return 'both';
      if (current === 'both') return 'sms';
      if (current === 'sms') return 'max';
      if (current === 'max') return null; // Reset
      return 'wa';
  };

  const handleChannelCycle = (index: number) => {
      // Prevent editing if message is not sent
      const currentStatus = contact.messageStatus?.[index];
      if (currentStatus !== 'sent') return;

      setContact(prev => {
          const currentChannels = [...(prev.messageChannels || [null, null, null, null])];
          const currentVal = currentChannels[index];
          const nextVal = cycleChannel(currentVal);
          currentChannels[index] = nextVal;
          return { ...prev, messageChannels: currentChannels as any };
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(contact);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Row 1 */}
        <InputField label="Имя" name="firstName" value={contact.firstName} onChange={handleChange} />
        <InputField label="Фамилия" name="lastName" value={contact.lastName} onChange={handleChange} />
        
        {/* Row 2 */}
        <div>
            <label htmlFor="phoneNumber" className="block text-sm font-medium text-text-secondary mb-1">
                Номер телефона <span className="text-error">*</span>
            </label>
            <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={contact.phoneNumber}
                onChange={handlePhoneNumberChange}
                required
                placeholder="79123456789"
                className="w-full px-3 py-2 rounded-lg bg-base text-text-primary border-transparent placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent shadow-neumorphic-inset"
            />
        </div>
        <InputField label="Дата рождения" name="birthDate" type="date" value={contact.birthDate || ''} onChange={handleChange} />

        {/* Row 3 */}
        <InputField label="Город" name="city" value={contact.city} onChange={handleChange} required />
        <InputField label="Дата регистрации" name="registrationDate" type="date" value={contact.registrationDate} onChange={handleChange} required />
        
        {/* Row 4 */}
        <SelectField 
            label="Статус" 
            name="status" 
            value={contact.status} 
            onChange={handleChange}
            options={['Создан', 'Приглашен в ХАБ', 'Активный']}
            required 
        />
        <SelectField 
            label="Вакансия" 
            name="vacancy" 
            value={contact.vacancy} 
            onChange={handleChange}
            options={['Courier', 'Eats Auto Courier']}
            required 
        />
      </div>

       <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">
                Статус отмены
            </label>
            <div className="flex flex-wrap items-center gap-6 mt-5">
                <label htmlFor="changedMindToggle" className="inline-flex items-center cursor-pointer gap-3 group">
                    <div className="relative">
                        <input
                            type="checkbox"
                            id="changedMindToggle"
                            name="changedMind"
                            className="sr-only peer"
                            checked={!!contact.changedMind}
                            onChange={handleToggleChange}
                        />
                        <div className="w-14 h-8 bg-base shadow-neumorphic-inset peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-1 after:left-1 after:bg-text-secondary after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:after:bg-error"></div>
                    </div>
                    <span className={`text-sm font-medium transition-colors ${contact.changedMind ? "text-error" : "text-text-secondary group-hover:text-text-primary"}`}>
                        Передумал
                    </span>
                </label>
                
                <label htmlFor="otherReasonToggle" className="inline-flex items-center cursor-pointer gap-3 group">
                    <div className="relative">
                        <input
                            type="checkbox"
                            id="otherReasonToggle"
                            name="otherReason"
                            className="sr-only peer"
                            checked={!!contact.otherReason}
                            onChange={handleToggleChange}
                        />
                        <div className="w-14 h-8 bg-base shadow-neumorphic-inset peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-1 after:left-1 after:bg-text-secondary after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:after:bg-warning"></div>
                    </div>
                    <span className={`text-sm font-medium transition-colors ${contact.otherReason ? "text-warning" : "text-text-secondary group-hover:text-text-primary"}`}>
                        Другие причины
                    </span>
                </label>
            </div>
        </div>

       <div className="pt-2">
            <label className="block text-sm font-medium text-text-secondary mb-2">
                История сообщений
            </label>
            <div className="p-4 rounded-lg bg-base shadow-neumorphic-inset space-y-3 custom-scrollbar overflow-y-auto max-h-[220px]">
                {[0, 1, 2, 3].map(index => {
                    const status = contact.messageStatus?.[index];
                    const date = contact.messageSentDates?.[index];
                    const isSent = status === 'sent';
                    const ch = contact.messageChannels?.[index];

                    return (
                        <div key={index} className="flex justify-between items-center text-sm">
                            <span className={isSent ? 'text-text-primary w-24' : 'text-text-secondary w-24'}>
                                Этап {index + 1}:
                            </span>
                            
                            <div className="flex items-center gap-4 flex-grow justify-end">
                                {/* Channel Cycle Button */}
                                <button 
                                    type="button" 
                                    onClick={() => handleChannelCycle(index)}
                                    disabled={!isSent}
                                    className={`transition-all duration-200 focus:outline-none px-2 py-1 rounded-lg bg-base shadow-neumorphic-sm hover:scale-105 active:scale-95 flex items-center gap-2 min-w-[70px] justify-center
                                        ${!isSent ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
                                    `}
                                    title={isSent ? "Нажмите для смены канала (WA -> TG -> Оба -> SMS -> Max)" : ""}
                                >
                                    {ch === 'both' ? (
                                        <div className="flex gap-1"><WhatsAppIcon size={16} className="text-success"/><TelegramIcon size={16} className="text-blue-500"/></div>
                                    ) : ch === 'wa' ? (
                                        <WhatsAppIcon size={16} className="text-success"/>
                                    ) : ch === 'tg' ? (
                                        <TelegramIcon size={16} className="text-blue-500"/>
                                    ) : ch === 'sms' ? (
                                        <MailIcon size={16} className="text-text-primary"/>
                                    ) : ch === 'max' ? (
                                        <MaxIcon size={16} className="text-purple-500"/>
                                    ) : (
                                        <span className="text-xs text-text-secondary">-</span>
                                    )}
                                </button>

                                {isSent ? (
                                    <span className="font-semibold text-success text-xs sm:text-sm whitespace-nowrap min-w-[120px] text-right">
                                        {date ? formatFullDateTime(date) : 'Отправлено'}
                                    </span>
                                ) : (
                                    <span className="text-text-secondary text-xs sm:text-sm whitespace-nowrap min-w-[120px] text-right">
                                        Не отправлено
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>


      <div className="flex justify-end items-center gap-4 pt-4">
        <NeumorphicButton
          type="button"
          onClick={onClose}
        >
          Отмена
        </NeumorphicButton>
        <NeumorphicButton
          type="submit"
          className="font-bold !text-accent"
        >
          Сохранить
        </NeumorphicButton>
      </div>
    </form>
  );
};

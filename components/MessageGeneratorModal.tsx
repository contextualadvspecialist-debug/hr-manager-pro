
import React, { useState, useEffect } from 'react';
import type { Contact, ToastMessage } from '../types';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';
import { WhatsAppIcon, TelegramIcon, MailIcon, MaxIcon } from './icons';
import { db } from '../services/db';
import { getDefaultTemplateContent } from '../utils/templateDefaults';

interface MessageGeneratorModalProps {
  isOpen: boolean;
  onClose: (copied: boolean, channels?: { wa: boolean, tg: boolean, sms: boolean, max: boolean }) => void;
  contact: Contact | null;
  addToast: (message: string, type: ToastMessage['type']) => void;
  messageIndex: number | null;
}

const offlineCities = [
    'москва', 'московская область', 'балашиха', 'видное', 'долгопрудный', 'домодедово', 
    'железнодорожный', 'жуковский', 'зеленоград', 'ивантеевка', 'королёв', 
    'коммунарка', 'сосенское', 'красногорск', 'лобня', 'люберцы', 'мытищи', 
    'одинцово', 'подольск', 'путилково', 'пушкино', 'раменское', 'рассказовка', 
    'реутов', 'троицк', 'химки', 'щербинка', 'щёлково', 'электросталь', 
    'южное бутово', 'санкт-петербург', 'ленинградская область', 'казань', 'краснодар', 
    'ростов-на-дону', 'новосибирск', 'екатеринбург', 'нижний новгород'
];

const declineCity = (city: string): string => {
    if (!city) return 'вашем городе';
    const lower = city.trim().toLowerCase();
    
    const exceptions: Record<string, string> = {
        // Федеральные города
        'москва': 'Москве', 'санкт-петербург': 'Санкт-Петербурге',
        // Миллионники
        'новосибирск': 'Новосибирске', 'екатеринбург': 'Екатеринбурге',
        'казань': 'Казани', 'нижний новгород': 'Нижнем Новгороде',
        'челябинск': 'Челябинске', 'самара': 'Самаре', 'омск': 'Омске',
        'ростов-на-дону': 'Ростове-на-Дону', 'уфа': 'Уфе',
        'красноярск': 'Красноярске', 'воронеж': 'Воронеже',
        'пермь': 'Перми', 'волгоград': 'Волгограде',
        'краснодар': 'Краснодаре', 'саратов': 'Саратове',
        'тюмень': 'Тюмени', 'тольятти': 'Тольятти',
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
        // Нестандартные склонения
        'ставрополь': 'Ставрополе', 'белгород': 'Белгороде',
        'владимир': 'Владимире', 'смоленск': 'Смоленске',
        'архангельск': 'Архангельске', 'мурманск': 'Мурманске',
        'псков': 'Пскове', 'калуга': 'Калуге',
        'сыктывкар': 'Сыктывкаре', 'петрозаводск': 'Петрозаводске',
        'якутск': 'Якутске', 'улан-удэ': 'Улан-Удэ',
        'орёл': 'Орле', 'орел': 'Орле',
        'нижний тагил': 'Нижнем Тагиле',
        'великий новгород': 'Великом Новгороде',
        // Прилагательные на -ский/-жский/-цкий
        'волжский': 'Волжском', 'грозный': 'Грозном', 'нальчик': 'Нальчике',
        'энгельс': 'Энгельсе', 'тольятти': 'Тольятти',
        // Pluralia tantum
        'ессентуки': 'Ессентуках',
        // Кавказ / Юг
        'пятигорск': 'Пятигорске', 'кисловодск': 'Кисловодске',
        'хасавюрт': 'Хасавюрте', 'дербент': 'Дербенте',
        // Московская область
        'московская область': 'Московской области',
        'ленинградская область': 'Ленинградской области',
        'видное': 'Видном', 'долгопрудный': 'Долгопрудном',
        'домодедово': 'Домодедово', 'железнодорожный': 'Железнодорожном',
        'жуковский': 'Жуковском', 'зеленоград': 'Зеленограде',
        'ивантеевка': 'Ивантеевке', 'королёв': 'Королёве',
        'коммунарка': 'Коммунарке', 'красногорск': 'Красногорске',
        'лобня': 'Лобне', 'люберцы': 'Люберцах',
        'мытищи': 'Мытищах', 'одинцово': 'Одинцово', 'подольск': 'Подольске',
        'путилково': 'Путилково', 'пушкино': 'Пушкино', 'раменское': 'Раменском',
        'рассказовка': 'Рассказовке', 'реутов': 'Реутове', 'троицк': 'Троицке',
        'химки': 'Химках', 'щербинка': 'Щербинке', 'щёлково': 'Щёлково',
        'электросталь': 'Электростали', 'южное бутово': 'Южном Бутово',
    };

    if (exceptions[lower]) return exceptions[lower];
    // -а/-я: Самара→Самаре, Уфа→Уфе
    if (/[ая]$/.test(lower)) return city.slice(0, -1) + 'е';
    // -ь (муж. род): Ставрополь→Ставрополе
    if (/ь$/.test(lower)) return city.slice(0, -1) + 'е';
    // -ский/-жский/-цкий/-зский → -ском (Волжский→Волжском)
    if (/[сжцз]кий$/.test(lower)) return city.slice(0, -3) + 'ком';
    // -ый → -ом (Грозный→Грозном, Долгопрудный→Долгопрудном)
    if (/ый$/.test(lower)) return city.slice(0, -2) + 'ом';
    // -ний/-дний → -нем/-днем (Нижний→Нижнем)
    if (/ний$/.test(lower)) return city.slice(0, -3) + 'нем';
    // прочие -ий → -ем
    if (/ий$/.test(lower)) return city.slice(0, -2) + 'ем';
    // Несклоняемые: Кемерово, Тольятти, Сочи…
    if (/[оеиу]$/.test(lower)) return city;
    // Остальные согласные: Омск→Омске
    return city + 'е';
};

const getPreposition = (city: string): string => {
    const lower = city.toLowerCase().trim();
    if (/^[вф][бвгджзклмнпрстфхцчшщ]/.test(lower)) return 'во';
    return 'в';
};

const detectGender = (firstName: string): 'f' | 'm' => {
    if (!firstName || firstName.trim() === '' || firstName === '-') return 'm';
    const lower = firstName.trim().toLowerCase();
    // Masculine names ending in а/я (exceptions to the general rule)
    const masculineExceptions = ['илья', 'никита', 'данила', 'кузьма', 'фома', 'рустам'];
    if (masculineExceptions.includes(lower)) return 'm';
    // Most names ending in а or я are feminine
    if (/[ая]$/.test(lower)) return 'f';
    return 'm';
};


const formatVacancy = (v: string): string => {
    const lower = (v || '').toLowerCase();
    if (lower.includes('auto') || lower.includes('авто')) return 'автокурьера';
    return 'курьера';
};

export const MessageGeneratorModal: React.FC<MessageGeneratorModalProps> = ({ isOpen, onClose, contact, addToast, messageIndex }) => {
  const [message, setMessage] = useState<string>('');
  const [wasCopied, setWasCopied] = useState(false);
  const [activatedVariant, setActivatedVariant] = useState<0 | 1>(0); // 0=short, 1=medium
  
  // States for channels
  const [sentViaWa, setSentViaWa] = useState(false);
  const [sentViaTg, setSentViaTg] = useState(false);
  const [sentViaSms, setSentViaSms] = useState(false);
  const [sentViaMax, setSentViaMax] = useState(false);
  
  const [lockedChannel, setLockedChannel] = useState<'wa' | 'tg' | 'sms' | 'max' | null>(null);

  useEffect(() => {
    if (isOpen && contact && messageIndex !== null) {
      setWasCopied(false);
      setSentViaWa(false);
      setSentViaTg(false);
      setSentViaSms(false);
      setSentViaMax(false);
      
      const generate = async () => {
          const status = String(contact.status || '').toLowerCase();
          const isActivated = status === 'активирован' || status.includes('активирован');
          const effectiveIndex = isActivated ? activatedVariant : (messageIndex ?? 0);
          const generatedMessage = await generateTemplateMessage(contact, effectiveIndex);
          setMessage(generatedMessage);
      };
      generate();

      const firstChannel = contact.messageChannels?.[0]; 
      
      // If previous messages used a specific channel, "lock" UI preference or pre-select?
      // Logic: If it's a followup message (index > 0), try to guide user to use the same channel.
      if (messageIndex > 0 && firstChannel) {
          if (firstChannel === 'both') {
              setSentViaWa(true);
              setSentViaTg(true);
          } else {
              setLockedChannel(firstChannel as any);
              if (firstChannel === 'wa') setSentViaWa(true);
              if (firstChannel === 'tg') setSentViaTg(true);
              if (firstChannel === 'sms') setSentViaSms(true);
              if (firstChannel === 'max') setSentViaMax(true);
          }
      } else {
          setLockedChannel(null);
      }
    }
  }, [isOpen, contact, messageIndex, activatedVariant]);

  const generateTemplateMessage = async (contact: Contact, index: number): Promise<string> => {
      const status = contact.status.toLowerCase();
      const city = contact.city || '';
      
      const rawName = contact.firstName;
      const hasName = rawName && rawName.trim() !== '' && rawName !== '-' && rawName.toLowerCase() !== 'undefined';
      
      const greetingFormal = hasName ? `Здравствуйте, ${rawName}!` : `Здравствуйте!`;
      const greetingInformal = hasName ? `Привет, ${rawName}!` : `Привет!`;

      const vacancyName = formatVacancy(contact.vacancy || 'курьер');
      const declinedCity = declineCity(city);
      const prep = getPreposition(declinedCity);
      const locationString = `${prep} ${declinedCity}`;

      // Gender-aware template variables for activated courier messages
      const gender = detectGender(rawName);
      const g_il = gender === 'f' ? 'ла' : 'л';      // получи{{g_il}} → получил/получила
      const g_shol = gender === 'f' ? 'шла' : 'шёл'; // про{{g_shol}} → прошёл/прошла

      const isOffline = offlineCities.includes(city.toLowerCase());
      
      let templateKey = '';

      if (status === 'создан' || status === 'вернулся') {
          if (index === 0) templateKey = isOffline ? 'welcome_offline' : 'welcome_online';
          else if (index === 1) templateKey = 'reminder1_created';
          else if (index === 2) templateKey = 'reminder2_created';
          else if (index === 3) templateKey = 'final_created';
      } else if (status.includes('приглашен')) {
          if (index === 0) templateKey = 'welcome_invited';
          else if (index === 1) templateKey = 'reminder1_invited';
          else if (index === 2) templateKey = 'reminder2_invited';
          else if (index === 3) templateKey = 'final_invited';
      } else if (status === 'активирован' || status.includes('активирован')) {
          if (index === 0) templateKey = 'activated_short';
          else if (index === 1) templateKey = 'activated_medium';
      }

      if (!templateKey) return 'Шаблон не найден.';

      const template = await db.templates.where('key').equals(templateKey).first();
      const content = template?.content ?? getDefaultTemplateContent(templateKey);
      if (!content) return 'Шаблон не найден.';

      let text = content;
      text = text.replace(/{{name}}/g, contact.firstName || 'Кандидат');
      text = text.replace(/{{city}}/g, city);
      text = text.replace(/{{city_prep}}/g, locationString);
      text = text.replace(/{{vacancy}}/g, vacancyName);
      text = text.replace(/{{greeting}}/g, greetingFormal);
      text = text.replace(/{{greeting_informal}}/g, greetingInformal);
      text = text.replace(/{{g_il}}/g, g_il);
      text = text.replace(/{{g_shol}}/g, g_shol);

      return text;
  };

  const getDigits = () => {
      if (!contact?.phoneNumber) return null;
      let digits = contact.phoneNumber.replace(/\D/g, '');
      if (digits.startsWith('8') && digits.length === 11) {
        digits = '7' + digits.slice(1);
      }
      return digits;
  };

  const handleTelegram = () => {
    const digits = getDigits();
    if (!digits || digits.length < 10) { addToast('Неверный номер телефона.', 'error'); return; }

    navigator.clipboard.writeText(message);
    const telegramUrl = `https://t.me/+${digits}`;
    window.open(telegramUrl, '_blank', 'noopener,noreferrer');
    
    setWasCopied(true);
    setSentViaTg(true);
    addToast('Сообщение скопировано! Открываю Telegram', 'success');
  };

  const handleWhatsApp = () => {
    const digits = getDigits();
    if (!digits || digits.length < 10) { addToast('Неверный номер телефона.', 'error'); return; }

    const encodedText = encodeURIComponent(message);
    const whatsAppUrl = `https://web.whatsapp.com/send?phone=${digits}&text=${encodedText}`;
    
    window.open(whatsAppUrl, '_blank', 'noopener,noreferrer');
    
    setWasCopied(true);
    setSentViaWa(true);
    addToast('Открываю WhatsApp Web...', 'success');
  };

  const handleSMS = () => {
      const digits = getDigits();
      if (!digits) { addToast('Неверный номер телефона.', 'error'); return; }
      
      const smsUrl = `sms:${digits}?body=${encodeURIComponent(message)}`;
      window.open(smsUrl, '_blank');
      
      setWasCopied(true);
      setSentViaSms(true);
      // Usually SMS implies fallback, so uncheck internet messengers if they were checked? 
      // Let's keep manual control for the user.
      addToast('Открываю SMS приложение...', 'success');
  };

  const handleMax = () => {
      navigator.clipboard.writeText(message);
      setWasCopied(true);
      setSentViaMax(true);
      addToast('Текст скопирован для Max. Помечено как отправленное.', 'success');
  };
  
  // Logic to handle exclusive checkboxes for SMS/Max vs Messengers
  const handleCheckChange = (channel: 'wa' | 'tg' | 'sms' | 'max') => {
      if (channel === 'wa') {
          setSentViaWa(!sentViaWa);
          if (!sentViaWa) { setSentViaSms(false); setSentViaMax(false); }
      }
      if (channel === 'tg') {
          setSentViaTg(!sentViaTg);
          if (!sentViaTg) { setSentViaSms(false); setSentViaMax(false); }
      }
      if (channel === 'sms') {
          const newVal = !sentViaSms;
          setSentViaSms(newVal);
          if (newVal) { setSentViaWa(false); setSentViaTg(false); setSentViaMax(false); }
      }
      if (channel === 'max') {
          const newVal = !sentViaMax;
          setSentViaMax(newVal);
          if (newVal) { setSentViaWa(false); setSentViaTg(false); setSentViaSms(false); }
      }
  };
  
  if (!contact) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => onClose(false)}
      title={`Сообщение: ${contact.firstName} ${contact.lastName} (${contact.city})`}
      size="large"
    >
      <div className="space-y-6">
        {/* Variant switcher for activated courier */}
        {String(contact.status || '').toLowerCase().includes('активирован') && (
          <div className="flex gap-2">
            <button
              onClick={() => setActivatedVariant(0)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                activatedVariant === 0
                  ? 'bg-warning text-black shadow-neumorphic-inset'
                  : 'bg-base shadow-neumorphic text-text-secondary hover:text-text-primary'
              }`}
            >
              ⚡ Короткий
            </button>
            <button
              onClick={() => setActivatedVariant(1)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                activatedVariant === 1
                  ? 'bg-warning text-black shadow-neumorphic-inset'
                  : 'bg-base shadow-neumorphic text-text-secondary hover:text-text-primary'
              }`}
            >
              ⚡⚡ Средний
            </button>
          </div>
        )}
        <div className="bg-base shadow-neumorphic-inset rounded-xl p-4">
            <p className="text-text-primary whitespace-pre-wrap">{message}</p>
            
            {/* Action Buttons Toolbar */}
            <div className="flex flex-wrap justify-end gap-3 mt-4 border-t border-border-color/50 pt-3">
                <NeumorphicButton 
                    onClick={handleWhatsApp} 
                    className="!py-1.5 !px-3 text-sm font-bold !text-success hover:scale-105 flex items-center gap-2"
                    title="Открыть в WhatsApp Web"
                >
                    <WhatsAppIcon size={16} />
                    WhatsApp
                </NeumorphicButton>
                <NeumorphicButton 
                    onClick={handleTelegram} 
                    className="!py-1.5 !px-3 text-sm font-bold !text-blue-500 hover:scale-105 flex items-center gap-2"
                    title="Скопировать и открыть Telegram"
                >
                    <TelegramIcon size={16} />
                    Telegram
                </NeumorphicButton>
                <NeumorphicButton 
                    onClick={handleSMS} 
                    className="!py-1.5 !px-3 text-sm font-bold !text-text-primary hover:scale-105 flex items-center gap-2"
                    title="Отправить SMS"
                >
                    <MailIcon size={16} />
                    SMS
                </NeumorphicButton>
                <NeumorphicButton 
                    onClick={handleMax} 
                    className="!py-1.5 !px-3 text-sm font-bold !text-purple-500 hover:scale-105 flex items-center gap-2"
                    title="Скопировать для Max"
                >
                    <MaxIcon size={16} />
                    Max
                </NeumorphicButton>
            </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 pt-4 border-t border-border-color">
          {/* Status Checkboxes */}
          <div className="flex flex-wrap items-center gap-4 bg-base shadow-neumorphic-inset px-4 py-2 rounded-xl">
              <span className="text-sm text-text-secondary font-medium mr-2">Отправлено в:</span>
              
              <label className="flex items-center gap-2 cursor-pointer" title="WhatsApp">
                  <input type="checkbox" checked={sentViaWa} onChange={() => handleCheckChange('wa')} className="w-4 h-4 accent-success cursor-pointer rounded" />
                  <span className={`text-sm ${sentViaWa ? 'text-success font-bold' : 'text-text-secondary'}`}>WA</span>
              </label>
              
              <label className="flex items-center gap-2 cursor-pointer" title="Telegram">
                  <input type="checkbox" checked={sentViaTg} onChange={() => handleCheckChange('tg')} className="w-4 h-4 accent-blue-500 cursor-pointer rounded" />
                  <span className={`text-sm ${sentViaTg ? 'text-blue-500 font-bold' : 'text-text-secondary'}`}>TG</span>
              </label>
              
              <div className="w-px h-4 bg-border-color mx-1"></div>
              
              <label className="flex items-center gap-2 cursor-pointer" title="SMS">
                  <input type="checkbox" checked={sentViaSms} onChange={() => handleCheckChange('sms')} className="w-4 h-4 accent-gray-500 cursor-pointer rounded" />
                  <span className={`text-sm ${sentViaSms ? 'text-text-primary font-bold' : 'text-text-secondary'}`}>SMS</span>
              </label>
              
              <label className="flex items-center gap-2 cursor-pointer" title="Max Messenger">
                  <input type="checkbox" checked={sentViaMax} onChange={() => handleCheckChange('max')} className="w-4 h-4 accent-purple-500 cursor-pointer rounded" />
                  <span className={`text-sm ${sentViaMax ? 'text-purple-500 font-bold' : 'text-text-secondary'}`}>Max</span>
              </label>
          </div>

          <div className="flex gap-4">
            <NeumorphicButton 
                onClick={() => onClose(true, { wa: sentViaWa, tg: sentViaTg, sms: sentViaSms, max: sentViaMax })} 
                className={`font-bold ${(sentViaWa || sentViaTg || sentViaSms || sentViaMax) ? '!text-success' : ''}`}
            >
              Сохранить
            </NeumorphicButton>
          </div>
        </div>
      </div>
    </Modal>
  );
};

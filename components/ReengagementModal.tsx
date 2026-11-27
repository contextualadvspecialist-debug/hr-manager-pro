
import React, { useState, useEffect } from 'react';
import type { Contact, ToastMessage } from '../types';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';
import { CheckIcon, WhatsAppIcon, TelegramIcon, MailIcon, MaxIcon } from './icons';
import { db } from '../services/db';

interface ReengagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  contact: Contact | null;
  onSent: (contact: Contact, channels?: { wa: boolean, tg: boolean, sms: boolean, max: boolean }) => void;
  addToast: (message: string, type: ToastMessage['type']) => void;
}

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
    // -ый → -ом
    if (/ый$/.test(lower)) return city.slice(0, -2) + 'ом';
    // -ний → -нем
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

const VARIANT_LABELS: { key: string; label: string }[] = [
  { key: 'reengagement',   label: 'Классический' },
  { key: 'reengagement_a', label: 'Вариант A' },
  { key: 'reengagement_b', label: 'Вариант B' },
];

const DEFAULT_TEMPLATES: Record<string, string> = {
  reengagement: `{{greeting}} 👋\nНа связи Дмитрий, Яндекс Еда.\nКакое-то время назад Вы интересовались работой курьером {{city_prep}} и даже начали регистрацию, но, возможно, планы изменились или просто не хватило времени закончить оформление. Это бывает! 😊 Если сейчас для Вас снова актуален доход и гибкий график, предлагаю вернуться к нам. Возобновить процесс можно в один клик по ссылке: https://clck.ru/3Uhnkb\nЕсли появятся вопросы или нужна помощь на каком-то этапе — не стесняйтесь, пишите, я на связи! 📲`,
  reengagement_a: `{{greeting}} 👋\n\nЭто Дмитрий, Яндекс Еда. Пару месяцев назад вы начали регистрацию курьером {{city_prep}}, но не завершили.\n\nСейчас хороший момент вернуться — заказов много, старт быстрый. Доход от 60 000 ₽/мес при полной занятости 🚴\n\nЗавершить оформление → https://clck.ru/3Uhnkb\n\nЕсть вопросы — пишите, я на связи 📲`,
  reengagement_b: `{{greeting}} 👋\nНа связи Дмитрий, Яндекс Еда.\n\nКакое-то время назад вы начинали регистрацию курьером {{city_prep}} — и это круто, что решились попробовать! Планы меняются, это нормально 😊\n\nЕсли сейчас снова актуально — рады вернуть вас. Условия те же:\n📦 Гибкий график — сами выбираете когда работать\n💰 Доход от 60 000 ₽/мес\n⚡ Оформление занимает 1 день\n\nВозобновить можно прямо сейчас → https://clck.ru/3Uhnkb\n\nНужна помощь на любом этапе — просто напишите, я рядом 📲`,
};

export const ReengagementModal: React.FC<ReengagementModalProps> = ({ isOpen, onClose, contact, onSent, addToast }) => {
  const [message, setMessage] = useState<string>('');
  const [rawTemplates, setRawTemplates] = useState<Record<string, string>>({});

  const getDefaultVariantKey = () => {
    const saved = localStorage.getItem('defaultReengagementVariant') || 'classic';
    if (saved === 'a') return 'reengagement_a';
    if (saved === 'b') return 'reengagement_b';
    return 'reengagement';
  };

  const [selectedVariant, setSelectedVariant] = useState<string>(getDefaultVariantKey);

  const [sentViaWa, setSentViaWa] = useState(false);
  const [sentViaTg, setSentViaTg] = useState(false);
  const [sentViaSms, setSentViaSms] = useState(false);
  const [sentViaMax, setSentViaMax] = useState(false);

  const applyTemplate = (templateContent: string, c: typeof contact) => {
      if (!c) return;
      const rawName = c.firstName;
      const hasName = rawName && rawName.trim() !== '' && rawName !== '-' && rawName.toLowerCase() !== 'undefined';
      const greeting = hasName ? `Привет, ${rawName}!` : `Здравствуйте!`;
      const city = c.city || '';
      const declinedCity = declineCity(city);
      const prep = getPreposition(declinedCity);
      const locationString = city ? `${prep} ${declinedCity}` : 'Вашем городе';
      let text = templateContent;
      text = text.replace(/{{name}}/g, hasName ? rawName : '');
      text = text.replace(/{{city}}/g, city);
      text = text.replace(/{{city_prep}}/g, locationString);
      text = text.replace(/{{greeting}}/g, greeting);
      setMessage(text);
  };

  // Load all templates when modal opens
  useEffect(() => {
    if (isOpen && contact) {
        setSentViaWa(false);
        setSentViaTg(false);
        setSentViaSms(false);
        setSentViaMax(false);
        setSelectedVariant(getDefaultVariantKey());

        const load = async () => {
            const keys = ['reengagement', 'reengagement_a', 'reengagement_b'];
            const dbResults = await Promise.all(
                keys.map(k => db.templates.where('key').equals(k).first())
            );
            const loaded: Record<string, string> = {};
            keys.forEach((k, i) => {
                loaded[k] = dbResults[i]?.content ?? DEFAULT_TEMPLATES[k];
            });
            setRawTemplates(loaded);
            applyTemplate(loaded['reengagement'], contact);
        };
        load();
    }
  }, [isOpen, contact]);

  // Re-apply when variant switches
  useEffect(() => {
    if (rawTemplates[selectedVariant] && contact) {
        applyTemplate(rawTemplates[selectedVariant], contact);
    }
  }, [selectedVariant, rawTemplates]);

  const getCleanPhone = () => {
      if (!contact?.phoneNumber) return '';
      let digits = contact.phoneNumber.replace(/\D/g, '');
      if (digits.startsWith('8') && digits.length === 11) {
          digits = '7' + digits.slice(1);
      }
      return digits;
  };

  const handleWhatsApp = () => {
      const digits = getCleanPhone();
      if (digits.length < 10) { addToast('Некорректный номер телефона', 'error'); return; }
      const encodedText = encodeURIComponent(message);
      const url = `https://web.whatsapp.com/send?phone=${digits}&text=${encodedText}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      setSentViaWa(true);
  };

  const handleTelegram = () => {
      const digits = getCleanPhone();
      if (digits.length < 10) { addToast('Некорректный номер телефона', 'error'); return; }
      navigator.clipboard.writeText(message);
      addToast('Текст скопирован. Вставьте его в чат.', 'info');
      const url = `https://t.me/+${digits}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      setSentViaTg(true);
  };

  const handleSMS = () => {
      const digits = getCleanPhone();
      if (!digits) { addToast('Неверный номер телефона.', 'error'); return; }
      const smsUrl = `sms:${digits}?body=${encodeURIComponent(message)}`;
      window.open(smsUrl, '_blank');
      setSentViaSms(true);
  };

  const handleMax = () => {
      navigator.clipboard.writeText(message);
      addToast('Текст скопирован для Max.', 'success');
      setSentViaMax(true);
  };

  const handleDone = () => {
      if (contact) {
          onSent(contact, { wa: sentViaWa, tg: sentViaTg, sms: sentViaSms, max: sentViaMax });
          onClose();
      }
  };

  if (!contact) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Вернуть кандидата">
        <div className="space-y-6">
            {/* Variant selector */}
            <div className="flex gap-2 justify-center">
                {VARIANT_LABELS.map(v => (
                    <button
                        key={v.key}
                        onClick={() => setSelectedVariant(v.key)}
                        className={`flex-1 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 focus:outline-none ${
                            selectedVariant === v.key
                                ? 'shadow-neumorphic-inset text-accent'
                                : 'shadow-neumorphic text-text-secondary hover:text-text-primary'
                        }`}
                    >
                        {v.label}
                    </button>
                ))}
            </div>
            <div className="bg-base shadow-neumorphic-inset rounded-xl p-4 max-h-[280px] overflow-y-auto custom-scrollbar">
                <p className="text-text-primary whitespace-pre-wrap text-sm break-words">{message}</p>
            </div>
            
            <div className="flex flex-col gap-3">
                <p className="text-sm text-text-secondary text-center">Отправить через:</p>
                <div className="flex flex-wrap gap-4 justify-center">
                    <NeumorphicButton onClick={handleWhatsApp} className="!text-success font-bold flex-1 justify-center"><WhatsAppIcon size={18}/> WA</NeumorphicButton>
                    <NeumorphicButton onClick={handleTelegram} className="!text-accent font-bold flex-1 justify-center"><TelegramIcon size={18}/> TG</NeumorphicButton>
                    <NeumorphicButton onClick={handleSMS} className="!text-text-primary font-bold flex-1 justify-center"><MailIcon size={18}/> SMS</NeumorphicButton>
                    <NeumorphicButton onClick={handleMax} className="!text-purple-500 font-bold flex-1 justify-center"><MaxIcon size={18}/> Max</NeumorphicButton>
                </div>
                {/* Phone number for Max — without +7 for easy search */}
                {contact?.phoneNumber && (() => {
                    let digits = contact.phoneNumber.replace(/\D/g, '');
                    if (digits.startsWith('8') && digits.length === 11) digits = '7' + digits.slice(1);
                    // Remove leading 7 → show 10-digit number
                    const maxPhone = digits.startsWith('7') ? digits.slice(1) : digits;
                    return (
                        <div className="flex items-center gap-2 bg-base shadow-neumorphic-inset rounded-xl px-3 py-2">
                            <MaxIcon size={16} className="text-purple-500 flex-shrink-0" />
                            <span className="text-xs text-text-secondary flex-shrink-0">Номер для Max:</span>
                            <span className="text-sm font-mono font-semibold text-text-primary flex-1 select-all">{maxPhone}</span>
                            <button
                                onClick={() => { navigator.clipboard.writeText(maxPhone); addToast('Номер скопирован', 'success'); }}
                                className="text-xs text-text-secondary hover:text-accent transition-colors px-2 py-0.5 rounded-lg shadow-neumorphic hover:shadow-neumorphic-inset flex-shrink-0"
                                title="Скопировать номер без +7"
                            >
                                Копировать
                            </button>
                        </div>
                    );
                })()}
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t border-border-color mt-2">
                <NeumorphicButton onClick={onClose}>Отмена</NeumorphicButton>
                <NeumorphicButton 
                    onClick={handleDone}
                    className={`font-bold flex items-center gap-2 ${sentViaWa || sentViaTg || sentViaSms || sentViaMax ? '!text-success' : 'text-text-primary'}`}
                >
                    {(sentViaWa || sentViaTg || sentViaSms || sentViaMax) && <CheckIcon size={16} />}
                    Готово
                </NeumorphicButton>
            </div>
        </div>
    </Modal>
  );
};

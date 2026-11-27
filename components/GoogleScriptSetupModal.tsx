
import React, { useState } from 'react';
import { Modal } from './Modal';
import { NeumorphicButton } from './NeumorphicButton';

interface GoogleScriptSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SPREADSHEET_ID = import.meta.env.VITE_CONTACTS_SPREADSHEET_ID?.trim() || 'YOUR_GOOGLE_SPREADSHEET_ID';

const googleScriptCode = `
// --- ОБНОВЛЕНИЕ: Поддержка даты задачи (Task Date) ---
// 1. ID ВАШЕЙ GOOGLE ТАБЛИЦЫ
const SPREADSHEET_ID = '${SPREADSHEET_ID}';

// 2. УКАЖИТЕ НАЗВАНИЕ ЛИСТА, ГДЕ ХРАНЯТСЯ КОНТАКТЫ
const SHEET_NAME = 'Лиды'; 

// --- ДАЛЬШЕ КОД МЕНЯТЬ НЕ НУЖНО ---

// Словари синонимов для умного поиска колонок (Smart Mapping)
const COLUMN_MAPPING = {
  phone: ['номер телефона', 'телефон', 'phone', 'mobile', 'тел'],
  firstName: ['имя', 'firstname', 'name'],
  lastName: ['фамилия', 'lastname', 'surname'],
  city: ['город', 'city', 'town'],
  vacancy: ['вакансия', 'vacancy', 'position'],
  status: ['статус', 'status'],
  regDate: ['дата регистрации', 'дата', 'registration date', 'date'],
  state: ['состояние', 'state', 'связь'],
  note: ['примечание', 'note', 'comment', 'comments'],
  taskDate: ['дата задачи', 'срок', 'срок задачи', 'due date', 'task date'],
  msg1: ['1'],
  msg2: ['2'],
  msg3: ['3'],
  msg4: ['4'],
  reengStatus: ['возврат', 'R', 'reengagement'],
  reengDate: ['дата возврата', 'S', 'reengagement date']
};

function normalizeHeader(header) {
  return String(header || '').toLowerCase().trim();
}

function getColumnIndex(headers, keys) {
  for (let i = 0; i < headers.length; i++) {
    const h = normalizeHeader(headers[i]);
    if (keys.some(k => h === k)) return i;
  }
  return -1;
}

function getLast10Digits(val) {
  if (!val) return '';
  const digits = String(val).replace(/\\D/g, '');
  if (digits.length < 10) return digits;
  return digits.slice(-10);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Server busy' })).setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) throw new Error(\`Лист "\${SHEET_NAME}" не найден.\`);
    
    const payload = JSON.parse(e.postData.contents);
    let result;
    
    switch(payload.action) {
      case 'saveContact':
        result = handleSaveContact(sheet, payload.contact);
        break;
      case 'deleteContact':
        result = handleDeleteContact(sheet, payload.phoneNumber);
        break;
      default:
        throw new Error(\`Неизвестное действие: \${payload.action}\`);
    }
    
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: error.toString() })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function handleSaveContact(sheet, contact) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn() || 1).getValues()[0];
  const phoneIndex = getColumnIndex(headers, COLUMN_MAPPING.phone);
  if (phoneIndex === -1) throw new Error("Не найдена колонка телефона.");
  
  const lookupPhoneLast10 = getLast10Digits(contact.phoneNumber);
  const lastRow = sheet.getLastRow();
  const startRow = 2; 
  
  let phoneColumnValues = [];
  if (lastRow >= startRow) {
      phoneColumnValues = sheet.getRange(startRow, phoneIndex + 1, lastRow - startRow + 1, 1).getDisplayValues();
  }
  
  let rowIndex = -1;
  let insertRow = -1;

  for (let i = 0; i < phoneColumnValues.length; i++) {
    const val = String(phoneColumnValues[i][0]);
    if (getLast10Digits(val) === lookupPhoneLast10) {
      rowIndex = i + startRow;
      break; 
    }
    if (insertRow === -1 && !val.trim()) {
      insertRow = i + startRow;
    }
  }

  const rowData = new Array(headers.length).fill('');
  
  let cleanPhone = String(contact.phoneNumber || '').replace(/\\D/g, '');
  if (cleanPhone.startsWith('8') && cleanPhone.length === 11) cleanPhone = '7' + cleanPhone.slice(1);
  else if (cleanPhone.length === 10) cleanPhone = '7' + cleanPhone;
  const phoneToWrite = "'" + cleanPhone; 

  fillCell(rowData, headers, COLUMN_MAPPING.phone, phoneToWrite);
  fillCell(rowData, headers, COLUMN_MAPPING.firstName, contact.firstName);
  fillCell(rowData, headers, COLUMN_MAPPING.lastName, contact.lastName);
  fillCell(rowData, headers, COLUMN_MAPPING.city, contact.city);
  fillCell(rowData, headers, COLUMN_MAPPING.vacancy, contact.vacancy);
  fillCell(rowData, headers, COLUMN_MAPPING.status, contact.status);
  fillCell(rowData, headers, COLUMN_MAPPING.regDate, contact.registrationDate ? contact.registrationDate.split('T')[0] : '');
  
  // Logic for state column
  let stateValue = '';
  if (contact.changedMind) {
      stateValue = 'Передумал';
  } else if (contact.otherReason) {
      stateValue = 'Другие причины';
  }
  fillCell(rowData, headers, COLUMN_MAPPING.state, stateValue);
  
  fillCell(rowData, headers, COLUMN_MAPPING.note, contact.note);
  
  // Save Task Date
  fillCell(rowData, headers, COLUMN_MAPPING.taskDate, contact.noteDueDate ? contact.noteDueDate.split('T')[0] : '');

  handleMessageColumn(rowData, headers, COLUMN_MAPPING.msg1, contact, 0);
  handleMessageColumn(rowData, headers, COLUMN_MAPPING.msg2, contact, 1);
  handleMessageColumn(rowData, headers, COLUMN_MAPPING.msg3, contact, 2);
  handleMessageColumn(rowData, headers, COLUMN_MAPPING.msg4, contact, 3);
  
  // --- RE-ENGAGEMENT LOGIC ---
  const reengStatusIndex = getColumnIndex(headers, COLUMN_MAPPING.reengStatus) !== -1 ? getColumnIndex(headers, COLUMN_MAPPING.reengStatus) : 17;
  const reengDateIndex = getColumnIndex(headers, COLUMN_MAPPING.reengDate) !== -1 ? getColumnIndex(headers, COLUMN_MAPPING.reengDate) : 18;
  
  const requiredLength = Math.max(rowData.length, reengStatusIndex + 1, reengDateIndex + 1);
  while (rowData.length < requiredLength) {
      rowData.push("");
  }

  if (contact.reengagementMessageSent) {
      let statusText = 'отп';
      const channel = contact.reengagementChannel;
      if (channel === 'wa') statusText = 'WA';
      else if (channel === 'tg') statusText = 'TG';
      else if (channel === 'both') statusText = 'WA+TG';
      else if (channel === 'sms') statusText = 'SMS';
      else if (channel === 'max') statusText = 'Max';
      
      rowData[reengStatusIndex] = statusText;
      
      if (contact.reengagementDate) {
          const d = new Date(contact.reengagementDate);
          rowData[reengDateIndex] = "'" + Utilities.formatDate(d, Session.getScriptTimeZone(), "dd.MM.yyyy HH:mm:ss");
      }
  }

  const currentMaxCols = sheet.getMaxColumns();
  if (rowData.length > currentMaxCols) {
      sheet.insertColumnsAfter(currentMaxCols, rowData.length - currentMaxCols);
  }

  if (rowIndex !== -1) {
    sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
    return { status: 'success', message: 'Контакт обновлен' };
  } else {
    if (insertRow === -1) {
      insertRow = lastRow + 1;
      if (insertRow < 2) insertRow = 2;
    }
    sheet.getRange(insertRow, 1, 1, rowData.length).setValues([rowData]);
    return { status: 'success', message: 'Контакт создан' };
  }
}

function fillCell(rowData, headers, keys, value) {
  const index = getColumnIndex(headers, keys);
  if (index !== -1) {
    rowData[index] = value || '';
  }
}

function handleMessageColumn(rowData, headers, keys, contact, msgIdx) {
  const index = getColumnIndex(headers, keys);
  if (index !== -1) {
    const isSent = contact.messageStatus && contact.messageStatus[msgIdx] === 'sent';
    let statusText = '';
    if (isSent) {
       const channel = contact.messageChannels ? contact.messageChannels[msgIdx] : null;
       if (channel === 'wa') statusText = 'WA';
       else if (channel === 'tg') statusText = 'TG';
       else if (channel === 'both') statusText = 'WA+TG';
       else if (channel === 'sms') statusText = 'SMS';
       else if (channel === 'max') statusText = 'Max';
       else statusText = 'отп'; 
    }
    rowData[index] = statusText;
    
    if (index + 1 < rowData.length) {
        let dateStr = '';
        if (isSent && contact.messageSentDates && contact.messageSentDates[msgIdx]) {
             const d = new Date(contact.messageSentDates[msgIdx]);
             dateStr = "'" + Utilities.formatDate(d, Session.getScriptTimeZone(), "dd.MM.yyyy HH:mm:ss");
        }
        rowData[index + 1] = dateStr;
    }
  }
}

function handleDeleteContact(sheet, phoneNumber) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("Лист пуст");

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const phoneIndex = getColumnIndex(headers, COLUMN_MAPPING.phone);
  if (phoneIndex === -1) throw new Error("Не найдена колонка телефона");

  const lookupPhoneLast10 = getLast10Digits(phoneNumber);
  const phoneColumnValues = sheet.getRange(2, phoneIndex + 1, lastRow - 1, 1).getDisplayValues();

  let rowIndexToDelete = -1;
  for (let i = 0; i < phoneColumnValues.length; i++) {
    if (getLast10Digits(phoneColumnValues[i][0]) === lookupPhoneLast10) {
      rowIndexToDelete = i + 2;
      break;
    }
  }

  if (rowIndexToDelete !== -1) {
    sheet.deleteRow(rowIndexToDelete);
    return { status: 'success', message: 'Контакт удален' };
  } else {
    return { status: 'success', message: 'Контакт не найден' };
  }
}
`;

const InstructionStep: React.FC<{ number: number; title: string; children: React.ReactNode }> = ({ number, title, children }) => (
    <div>
        <h3 className="text-xl font-bold text-text-primary mb-2">
            <span className="text-accent mr-2">{number}.</span>{title}
        </h3>
        <div className="pl-6 space-y-2 text-text-secondary">{children}</div>
    </div>
);

export const GoogleScriptSetupModal: React.FC<GoogleScriptSetupModalProps> = ({ isOpen, onClose }) => {
    const [isCopied, setIsCopied] = useState(false);
    
    const handleCopy = () => {
        navigator.clipboard.writeText(googleScriptCode.trim());
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Настройка выгрузки в Google Таблицу" size="xl">
            <div className="space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar pr-4">
                <p className="text-text-secondary">
                    Внимание! Код скрипта был обновлен для поддержки сохранения "Даты задачи".
                </p>
                
                <div className="bg-warning/10 p-4 rounded-xl border border-warning/20 mb-2">
                    <p className="font-bold text-warning mb-1">Обязательное действие:</p>
                    <p className="text-sm text-text-secondary">Добавьте в вашу Google Таблицу новую колонку с названием <strong>"Дата задачи"</strong> или <strong>"Срок"</strong>.</p>
                </div>

                <InstructionStep number={1} title="Откройте скрипт">
                    <p>
                        Откройте Google Apps Script в новой вкладке:
                        <a href="https://script.google.com/home/all" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline ml-2">
                            Мои проекты
                        </a>
                    </p>
                    <p>Выберите ваш текущий проект.</p>
                </InstructionStep>

                <InstructionStep number={2} title="Замените код">
                    <p>Полностью удалите старый код и вставьте этот обновленный:</p>
                    <div className="relative bg-base shadow-neumorphic-inset p-4 rounded-lg my-2">
                        <NeumorphicButton
                            onClick={handleCopy}
                            className="absolute top-2 right-2 !py-1 !px-3 text-sm"
                        >
                            {isCopied ? 'Скопировано!' : 'Копировать'}
                        </NeumorphicButton>
                        <pre className="text-xs text-text-primary overflow-x-auto custom-scrollbar">
                            <code>{googleScriptCode.trim()}</code>
                        </pre>
                    </div>
                </InstructionStep>

                <InstructionStep number={3} title="Создайте новую версию (КРИТИЧНО!)">
                    <div className="bg-error/10 p-4 rounded-xl border border-error/20 mb-2">
                        <p className="font-bold text-error">ВНИМАНИЕ: Обязательно создайте новое развертывание, иначе изменения не вступят в силу!</p>
                    </div>
                    <ul className="list-disc pl-6 text-sm space-y-2">
                        <li>Нажмите кнопку <strong>"Начать развертывание" (Deploy)</strong> (синяя кнопка справа вверху).</li>
                        <li>Выберите <strong>"Управление развертываниями" (Manage deployments)</strong>.</li>
                        <li>В левой колонке выберите "Активное" (Active) развертывание.</li>
                        <li>Нажмите иконку <strong>карандаша (✏️)</strong> вверху для редактирования.</li>
                        <li>В выпадающем списке <strong>"Версия" (Version)</strong> ОБЯЗАТЕЛЬНО выберите <strong>"Новая версия" (New version)</strong>.</li>
                        <li>Нажмите кнопку <strong>"Развернуть" (Deploy)</strong> внизу.</li>
                    </ul>
                </InstructionStep>
            </div>
            <div className="flex justify-end gap-4 pt-4 mt-4 border-t border-border-color">
                <NeumorphicButton onClick={onClose} className="font-bold">
                    Закрыть
                </NeumorphicButton>
            </div>
        </Modal>
    );
};

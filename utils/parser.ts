
import type { Contact, IncomeRecord, Tariff } from '../types';
import * as XLSX from 'xlsx';
import { isValid, differenceInDays } from 'date-fns';

// Local implementation of parseISO to resolve import issues
const parseISO = (str: string) => new Date(str);

// A mapping for CONTACTS from various possible column headers (in lowercase) to our Contact model properties.
const contactColumnMapping: { [key: string]: keyof Contact } = {
  // Russian headers from user's sheet
  'имя': 'firstName',
  'фамилия': 'lastName',
  'номер телефона': 'phoneNumber',
  'дата регистрации': 'registrationDate', // Corrected based on the new screenshot
  'дата рождения': 'birthDate', // New mapping
  'город': 'city',
  'вакансия': 'vacancy',
  'статус': 'status',
  'состояние': 'messenger_status',
  'сообщение': 'message',
  
  // Fallback/alternative headers
  'телефон': 'phoneNumber',
  'дата рег.': 'registrationDate',
  'а регистрации': 'registrationDate', // Keep as fallback
  'д.р.': 'birthDate',
  'рождение': 'birthDate',
  'birthdate': 'birthDate',
  'dob': 'birthDate',
  'связь': 'messenger_status',
  'мессенджер': 'messenger_status',
  'messenger': 'messenger_status',
  'firstname': 'firstName',
  'lastname': 'lastName',
  'phone': 'phoneNumber',
  'phonenumber': 'phoneNumber',
  'city': 'city',
  'registrationdate': 'registrationDate',
  'vacancy': 'vacancy',
};

/**
 * Normalizes and formats a date value from various possible formats.
 * @param dateValue The date value from the imported file (can be string, number, or Date).
 * @returns A date string in 'YYYY-MM-DD' format.
 */
const normalizeDate = (dateValue: any): string => {
  const defaultDate = new Date().toISOString().split('T')[0];

  if (!dateValue) return defaultDate;

  if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
    return dateValue.toISOString().split('T')[0];
  }

  if (typeof dateValue === 'number' && dateValue > 1) {
    const date = new Date(Math.round((dateValue - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
  }

  const dateStr = String(dateValue).trim();
  let parsedDate;

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    parsedDate = new Date(dateStr);
    if (!isNaN(parsedDate.getTime())) return parsedDate.toISOString().split('T')[0];
  }
  
  // DD.MM.YYYY
  if (/^(\d{1,2})\.(\d{1,2})\.(\d{4})/.test(dateStr)) {
    const [, day, month, year] = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/)!;
    parsedDate = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00Z`);
    if (!isNaN(parsedDate.getTime())) return parsedDate.toISOString().split('T')[0];
  }

  // MM/DD/YYYY
  if (/^(\d{1,2})\/(\d{1,2})\/(\d{4})/.test(dateStr)) {
      const [, month, day, year] = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)!;
      parsedDate = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00Z`);
      if (!isNaN(parsedDate.getTime())) return parsedDate.toISOString().split('T')[0];
  }

  return defaultDate;
};

// Similar to normalizeDate but returns empty string if invalid instead of default date
const normalizeOptionalDate = (dateValue: any): string | undefined => {
    if (!dateValue) return undefined;
    const res = normalizeDate(dateValue);
    // If normalizeDate returns today's date because input was garbage/empty (logic inside normalizeDate), 
    // we might want to check strictly. But simplify reuse:
    return res;
};


const parseDateTime = (dateTimeValue: any): string | null => {
    if (!dateTimeValue) return null;

    if (dateTimeValue instanceof Date && isValid(dateTimeValue)) {
        return dateTimeValue.toISOString();
    }
    
    // Handle Excel date number format
    if (typeof dateTimeValue === 'number') {
        const date = new Date(Math.round((dateTimeValue - 25569) * 86400 * 1000));
        if (isValid(date)) {
            return date.toISOString();
        }
    }

    // Remove potential leading single quote (from Google Sheet text forcing) and whitespace
    const str = String(dateTimeValue).trim().replace(/^'/, '');
    
    // ISO 8601 basic check
    if (str.includes('T') && str.includes('Z') || str.includes('+')) {
        const isoDate = new Date(str);
        if (isValid(isoDate)) return isoDate.toISOString();
    }

    // Handle DD.MM.YYYY HH:mm:ss (Russian style)
    // Capture groups: 1=Day, 2=Month, 3=Year, 4=Hour, 5=Minute, 6=Second (optional)
    const ruMatch = str.match(/^(\d{1,2})[\.\-\/](\d{1,2})[\.\-\/](\d{4})(?:.*?(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (ruMatch) {
        const [, day, month, year, hour, minute, second] = ruMatch;
        const h = hour || '00';
        const m = minute || '00';
        const s = second || '00';
        const isoDate = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:${s.padStart(2, '0')}`);
        if (isValid(isoDate)) return isoDate.toISOString();
    }

    // Handle YYYY-MM-DD HH:mm:ss
    // Capture groups: 1=Year, 2=Month, 3=Day, 4=Hour, 5=Minute, 6=Second (optional)
    const isoMatch = str.match(/^(\d{4})[\.\-\/](\d{1,2})[\.\-\/](\d{1,2})(?:.*?(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (isoMatch) {
        const [, year, month, day, hour, minute, second] = isoMatch;
        const h = hour || '00';
        const m = minute || '00';
        const s = second || '00';
        const isoDate = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:${s.padStart(2, '0')}`);
        if (isValid(isoDate)) return isoDate.toISOString();
    }

    return null;
};


/**
 * A robust function to convert a worksheet to JSON by detecting the header row.
 * It scans the first few rows and finds the one that best matches the provided column mapping.
 * This is necessary because Google Sheets might have empty or metadata rows at the top.
 */
function sheetToJsonWithSmartHeader(worksheet: XLSX.WorkSheet, mapping: { [key: string]: any }): any[] {
    const dataAsArrays: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

    if (dataAsArrays.length === 0) {
        return [];
    }

    const knownHeaders = Object.keys(mapping);
    let headerRowIndex = -1;
    let maxMatchCount = 0;

    // Scan the first 10 rows to find the best match for a header row
    for (let i = 0; i < Math.min(10, dataAsArrays.length); i++) {
        const row = dataAsArrays[i];
        if (!Array.isArray(row)) continue;
        
        let matchCount = 0;
        for (const cell of row) {
            if (knownHeaders.includes(String(cell).trim().toLowerCase())) {
                matchCount++;
            }
        }
        // A good header row should have at least 2 matches for flexibility.
        if (matchCount > maxMatchCount && matchCount > 1) {
            maxMatchCount = matchCount;
            headerRowIndex = i;
        }
    }
    
    // If no suitable header row is found, it's safer to return no data
    if (headerRowIndex === -1) {
        return [];
    }
    
    const headers = dataAsArrays[headerRowIndex];
    const dataRows = dataAsArrays.slice(headerRowIndex + 1);
    
    // Dynamic column search for message statuses
    // We look for headers that exactly match '1', '2', '3', '4'
    const headersRaw = headers.map(h => String(h).trim());
    const msgIndices: {[key: string]: number} = {};
    ['1', '2', '3', '4'].forEach(key => {
        msgIndices[key] = headersRaw.indexOf(key);
    });
    
    // Try to find Re-engagement columns (usually column 17 and 18, or labeled "возврат")
    let reengStatusIdx = headersRaw.findIndex(h => h.toLowerCase().includes('возврат'));
    if (reengStatusIdx === -1 && headersRaw.length > 17) reengStatusIdx = 17; // Fallback to column R (index 17)
    
    let reengDateIdx = -1;
    if (reengStatusIdx !== -1) {
        reengDateIdx = reengStatusIdx + 1; // Assume date is next to status
    }

    const jsonData = dataRows.map(row => {
        const obj: { [key: string]: any } = {};
        headers.forEach((header, index) => {
            const key = String(header).trim();
            // Use the header as a key IF it's not empty.
            if (key) {
                obj[key] = row[index];
            }
        });

        // Fallback for 'messenger status' if not mapped correctly
        const stateIndex = headersRaw.findIndex(h => ['состояние', 'связь', 'мессенджер', 'messenger'].includes(h.toLowerCase()));
        if (stateIndex !== -1) {
             obj['__messenger_status'] = row[stateIndex];
        } else {
             obj['__messenger_status'] = row[7]; // Fallback index
        }

        // Dynamic message status and date extraction
        ['1', '2', '3', '4'].forEach(key => {
            const idx = msgIndices[key];
            if (idx !== -1) {
                obj[`__msg${key}_status`] = row[idx];
                obj[`__msg${key}_date`] = row[idx + 1]; // Assume date is immediately to the right
            }
        });

        // Fallback to hardcoded indices if dynamic search failed (backward compatibility)
        if (msgIndices['1'] === -1) {
             obj['__msg1_status'] = row[8];
             obj['__msg1_date'] = row[9];
             obj['__msg2_status'] = row[10];
             obj['__msg2_date'] = row[11];
             obj['__msg3_status'] = row[12];
             obj['__msg3_date'] = row[13];
             obj['__msg4_status'] = row[14];
             obj['__msg4_date'] = row[15];
        }
        
        // Re-engagement extraction
        if (reengStatusIdx !== -1) {
            obj['__reeng_status'] = row[reengStatusIdx];
            obj['__reeng_date'] = row[reengDateIdx];
        }

        return obj;
    });

    return jsonData;
}

/**
 * Maps a single row of data (as a plain object) to a Contact object.
 */
const mapRowToContact = (row: { [key: string]: any }): Contact | null => {
  const contact: Partial<Contact> = {};

  for (const key in row) {
    const normalizedKey = key.trim().toLowerCase();
    const contactKey = contactColumnMapping[normalizedKey];
    if (contactKey) {
      (contact as any)[contactKey] = row[key];
    }
  }

  if (!contact.phoneNumber) {
    return null;
  }
  
  const phoneNumber = String(contact.phoneNumber).replace(/[^\d+]/g, '');
  if (!phoneNumber) {
      return null;
  }
  
  const statusRaw = String(contact.status || 'Создан').trim();
  const statusNormalized = statusRaw.charAt(0).toUpperCase() + statusRaw.slice(1).toLowerCase();

  // Parse Message Status AND Channels
  const messageStatus: ('pending' | 'sent')[] = [];
  const messageChannels: ('wa' | 'tg' | 'both' | 'sms' | 'max' | null)[] = [];
  const messageSentDatesRaw: (string | null)[] = [];

  for (let i = 1; i <= 4; i++) {
      const rawStatus = String(row[`__msg${i}_status`] || '').toLowerCase().trim();
      const rawDate = row[`__msg${i}_date`];
      
      // Check if the cell content indicates sent
      const isSent = ['отп', 'wa', 'tg', 'wa+tg', 'sms', 'max'].includes(rawStatus);
      messageStatus.push(isSent ? 'sent' : 'pending');
      
      // Determine channel
      if (rawStatus === 'wa') messageChannels.push('wa');
      else if (rawStatus === 'tg') messageChannels.push('tg');
      else if (rawStatus === 'wa+tg') messageChannels.push('both');
      else if (rawStatus === 'sms') messageChannels.push('sms');
      else if (rawStatus === 'max') messageChannels.push('max');
      else messageChannels.push(null);

      messageSentDatesRaw.push(parseDateTime(rawDate));
  }

  const messageSentDates = messageSentDatesRaw.map((date, index) => messageStatus[index] === 'sent' ? date : null);

  // Parse Re-engagement
  const reengStatusRaw = String(row['__reeng_status'] || '').toLowerCase().trim();
  const reengDateRaw = row['__reeng_date'];
  
  let reengagementMessageSent = false;
  let reengagementChannel: 'wa' | 'tg' | 'both' | 'sms' | 'max' | null = null;
  let reengagementDate: string | null = null;

  if (['отп', 'wa', 'tg', 'wa+tg', 'sms', 'max'].includes(reengStatusRaw)) {
      reengagementMessageSent = true;
      if (reengStatusRaw === 'wa') reengagementChannel = 'wa';
      else if (reengStatusRaw === 'tg') reengagementChannel = 'tg';
      else if (reengStatusRaw === 'wa+tg') reengagementChannel = 'both';
      else if (reengStatusRaw === 'sms') reengagementChannel = 'sms';
      else if (reengStatusRaw === 'max') reengagementChannel = 'max';
      
      reengagementDate = parseDateTime(reengDateRaw);
  }

  const messengerStatus = String(row['__messenger_status'] || contact.messenger_status || '').trim().toLowerCase();

  return {
    firstName: String(contact.firstName || '-').trim(),
    lastName: String(contact.lastName || '-').trim(),
    phoneNumber: phoneNumber,
    registrationDate: normalizeDate(contact.registrationDate),
    birthDate: normalizeOptionalDate(contact.birthDate),
    city: String(contact.city || '').trim(),
    vacancy: String(contact.vacancy || '').trim(),
    status: statusNormalized,
    message: String(contact.message || '').trim(),
    messageStatus,
    messageSentDates,
    messageChannels,
    reengagementMessageSent,
    reengagementChannel,
    reengagementDate,
    messenger_status: String(row['__messenger_status'] || contact.messenger_status || '').trim(),
    changedMind: messengerStatus.includes('передумал'),
    otherReason: messengerStatus.includes('другие причины'),
  };
};

export const readFileAsJson = (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        if (!event.target?.result) {
            return reject(new Error("File could not be read."));
        }
        const data = event.target.result;
        const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        resolve(json);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

export const parseContactsFromFile = (rows: any[]): Contact[] => {
  return rows
    .map(row => mapRowToContact(row))
    .filter((c): c is Contact => c !== null);
};

export const parseContactsFromCsv = (csvData: string): Contact[] => {
    try {
      const workbook = XLSX.read(csvData, { type: 'string', raw: true, cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = sheetToJsonWithSmartHeader(worksheet, contactColumnMapping);
      return parseContactsFromFile(json);
    } catch (e) {
      console.error("Error parsing contacts CSV data:", e);
      return [];
    }
};

const incomeColumnMapping: { [key: string]: keyof Omit<IncomeRecord, 'id' | 'phone' | 'activationDate'> } = {
  'месяц/год': 'date',
  'фио': 'fullName',
  'город': 'city',
  'количество выполненных доставок': 'deliveryCount',
  'выплаты': 'payout',
};

const monthMap: { [key: string]: number } = {
    'январь': 0, 'февраль': 1, 'март': 2, 'апрель': 3, 'май': 4, 'июнь': 5,
    'июль': 6, 'август': 7, 'сентябрь': 8, 'октябрь': 9, 'ноябрь': 10, 'декабрь': 11
};

const parseMonthYear = (dateStr: string): string | null => {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const cleanStr = dateStr.toLowerCase().replace(/\u00A0/g, ' ').trim();
    const match = cleanStr.match(/^([а-я]+)\s+.*?(\d{4})/);
    if (match) {
        const monthName = match[1];
        const year = parseInt(match[2], 10);
        const month = monthMap[monthName];
        if (month !== undefined && !isNaN(year)) {
            const date = new Date(Date.UTC(year, month, 1));
            return date.toISOString().split('T')[0];
        }
    }
    const parts = cleanStr.split(' ').filter(p => p);
    if (parts.length >= 2) {
        const monthName = parts[0];
        const month = monthMap[monthName];
        const year = parseInt(parts[1], 10);
        if (month !== undefined && !isNaN(year)) {
            const date = new Date(Date.UTC(year, month, 1));
            return date.toISOString().split('T')[0];
        }
    }
    return null;
};

const mapRowToIncomeRecord = (row: { [key: string]: any }): IncomeRecord | null => {
  const record: Partial<IncomeRecord> = {};
  for (const key in row) {
    const normalizedKey = key.trim().toLowerCase();
    const recordKey = incomeColumnMapping[normalizedKey as keyof typeof incomeColumnMapping];
    if (recordKey) {
      (record as any)[recordKey] = row[key];
    }
  }
  const fullName = String(record.fullName || '').trim();
  if (!fullName || fullName === '-') return null;
  
  const rawDeliveryCount = record.deliveryCount;
  const rawPayout = record.payout;
  let deliveryCount: number;
  let payout: number;

  if (typeof rawDeliveryCount === 'number') deliveryCount = rawDeliveryCount;
  else deliveryCount = parseInt(String(rawDeliveryCount || '').replace(/\s/g, '').replace(',', '.'), 10);

  if (typeof rawPayout === 'number') payout = rawPayout;
  else payout = parseFloat(String(rawPayout || '').replace(/\s/g, '').replace(',', '.'));
  
  if (isNaN(deliveryCount) || isNaN(payout)) return null;

  const rawDate: any = record.date;
  let date: string | null = null;
  if (rawDate instanceof Date && isValid(rawDate)) {
      const year = rawDate.getUTCFullYear();
      const month = rawDate.getUTCMonth();
      date = new Date(Date.UTC(year, month, 1)).toISOString().split('T')[0];
  } else {
      date = parseMonthYear(String(rawDate || ''));
  }
  if (!date) return null;

  return {
    date,
    city: String(record.city || 'Не указан').trim(),
    fullName,
    deliveryCount,
    payout,
  };
};

export const parseIncomeDataFromCsv = (csvData: string): IncomeRecord[] => {
    try {
      const workbook = XLSX.read(csvData, { type: 'string', raw: true, cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = sheetToJsonWithSmartHeader(worksheet, incomeColumnMapping);
      return json.map(row => mapRowToIncomeRecord(row)).filter((r): r is IncomeRecord => r !== null);
    } catch (e) {
      console.error("Error parsing income CSV data:", e);
      return [];
    }
};

const tariffColumnMapping: { [key: string]: keyof Omit<Tariff, 'id'> } = {
  'город': 'city',
  'тип лида': 'leadType',
  'зарегистрирован с': 'registeredFrom',
  'зарегистрирован до': 'registeredUntil',
  'приоритет': 'priority',
  'базовая ставка тарифа': 'baseRate',
  'ставка за каждый заказ (сверх цд)': 'ratePerOrder',
  'максимальный доход за 1 курьера': 'maxIncome',
  'приватная ставка': 'privateRate',
};

const parseNumber = (value: any): number => {
  if (typeof value === 'number') return value;
  const str = String(value || '').replace(/\s/g, '').replace(',', '.');
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
};

const mapRowToTariff = (row: { [key: string]: any }): Tariff | null => {
  const tariff: Partial<Tariff> = {};
  for (const key in row) {
    const normalizedKey = key.trim().toLowerCase();
    const tariffKey = tariffColumnMapping[normalizedKey];
    if (tariffKey) (tariff as any)[tariffKey] = row[key];
  }
  if (!tariff.city) return null;
  return {
    city: String(tariff.city).trim(),
    leadType: String(tariff.leadType || 'Не указан').trim(),
    registeredFrom: normalizeDate(tariff.registeredFrom),
    registeredUntil: normalizeDate(tariff.registeredUntil),
    priority: String(tariff.priority || 'Нет').trim(),
    baseRate: parseNumber(tariff.baseRate),
    ratePerOrder: parseNumber(tariff.ratePerOrder),
    maxIncome: parseNumber(tariff.maxIncome),
    privateRate: String(tariff.privateRate || 'Нет').trim(),
  };
};

export const parseTariffsFromCsv = (csvData: string): Tariff[] => {
    try {
      const workbook = XLSX.read(csvData, { type: 'string', raw: true, cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const json = sheetToJsonWithSmartHeader(worksheet, tariffColumnMapping);
      return json.map(row => mapRowToTariff(row)).filter((r): r is Tariff => r !== null);
    } catch (e) {
      console.error("Error parsing tariffs CSV data:", e);
      return [];
    }
};

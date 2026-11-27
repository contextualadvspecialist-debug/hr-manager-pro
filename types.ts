
export interface Contact {
  id?: number;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  registrationDate: string;
  birthDate?: string; // New field for Date of Birth
  city: string;
  vacancy: string;
  status: string;
  message?: string;
  lastUpdated?: string;
  activationDate?: string;
  messageStatus?: ('pending' | 'sent')[];
  messageSentDates?: (string | null)[];
  messageSentManually?: boolean[];
  // New field: tracks which channel was used for each message step
  messageChannels?: ('wa' | 'tg' | 'both' | 'sms' | 'max' | null)[]; 
  changedMind?: boolean;
  otherReason?: boolean; // New field for "Other reasons"
  introMessageSent?: boolean;
  reengagementMessageSent?: boolean; // New field for re-engagement message status
  reengagementChannel?: 'wa' | 'tg' | 'both' | 'sms' | 'max' | null; // Track channel for re-engagement
  reengagementDate?: string | null; // Track date for re-engagement
  activatedMessageSent?: boolean; // Sent message to activated courier with no orders
  // Temporary fields for Google Sheet sync
  msg1_status?: string;
  msg2_status?: string;
  msg3_status?: string;
  msg4_status?: string;
  messenger_status?: string;
}

export type TimelineEventType = 'status_change' | 'message_sent' | 'note_added' | 'task_created' | 'task_completed' | 'manual_log' | 'info' | 'ai_analysis';

export interface TimelineEvent {
  id?: number;
  contactId: number;
  type: TimelineEventType;
  title: string;
  description?: string;
  timestamp: string;
  metadata?: any;
}

export type SortConfig = {
  key: keyof Contact;
  direction: 'ascending' | 'descending';
} | null;

export type FilterConfig = {
  city: string | null;
  statuses: string[];
  vacancies: string[];
  registrationDate: string | null;
  showPendingOnly?: boolean; // New flag for filtering pending actions
};

export interface ToastMessage {
  id: number | string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  persistent?: boolean;
  onClick?: () => void;
}

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

export interface UsefulNote {
  id?: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface IncomeRecord {
  id?: string; // combination of fullName and date
  date: string; // YYYY-MM-DD
  phone?: string;
  city: string;
  fullName: string;
  activationDate?: string; // YYYY-MM-DD
  deliveryCount: number;
  payout: number;
}

export interface Tariff {
  id?: number;
  city: string;
  leadType: string;
  registeredFrom: string;
  registeredUntil: string;
  priority: string;
  baseRate: number;
  ratePerOrder: number;
  maxIncome: number;
  privateRate: string;
}

export type TariffSortConfig = {
  key: keyof Tariff;
  direction: 'ascending' | 'descending';
} | null;

export interface AIPreset {
    id?: number;
    name: string;
    messagePrompt: string; // The "Persona" or system instruction for generating messages
    analysisPrompt: string; // The system instruction for analyzing replies
    isActive: boolean;
    // New scenario specific prompts
    scenarioWelcome?: string;
    scenarioInvited?: string;
    scenarioReminder1?: string;
    scenarioReminder2?: string;
    scenarioFinal?: string;
}

export interface MessageTemplate {
    id?: number;
    key: string;
    title: string;
    content: string;
    category: 'created' | 'invited' | 'reengagement';
    description?: string;
}

export interface ScriptTemplate {
    id?: number;
    title: string; // The objection (e.g. "Мало платите")
    text: string; // The answer
    category: string; // e.g. "Деньги", "График"
}

export interface Task {
  id?: number;
  contactId: number;
  title: string;
  description?: string;
  dueDate: string;
  status: 'pending' | 'completed';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
}

export interface PendingAction {
    id?: number;
    type: 'CREATE' | 'UPDATE' | 'DELETE';
    targetTable: 'contacts' | 'tasks'; // Expandable to other tables if needed later
    payload: any;
    timestamp: string;
}

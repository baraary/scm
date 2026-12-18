export type ComplaintStatus = 'pending' | 'investigating' | 'resolved';
export type ComplaintSeverity =
  | 'no_priority'
  | 'priority_1'
  | 'urgent'
  | 'immediate';

export type ActionDeadlineType = 'single' | 'range';

export interface FollowUpUpdatePayload {
  status: ComplaintStatus;
  severity: ComplaintSeverity;
  correctiveAction: string;
  actionExecutor: string;
  deadlineType: ActionDeadlineType;
  deadlineSingleDate: string;
  deadlineStartDate: string;
  deadlineEndDate: string;
  followUpResponsible: string;
  finalResult: string;
}

export interface ComplaintRecord {
  id: string;
  serial: string;
  createdAt: number;
  updatedAt: number;
  ward: string;
  submissionMethod: string;
  patientName: string;
  birthDate?: string;
  maritalStatus?: string;
  occupation?: string;
  education?: string;
  visitDate: string;
  registerDateTime: string;
  incidentDateTime: string;
  visitReason: string;
  hasInsurance?: 'دارد' | 'ندارد';
  insuranceType?: string;
  formFillerName: string;
  fillerRole?: string;
  phone: string;
  address?: string;
  staffRoles: string[];
  processIssues: string[];
  processOtherText: string;
  issueDescription: string;
  suggestion: string;
  status: ComplaintStatus;
  severity: ComplaintSeverity;
  // فیلدهای بخش اقدام اصلاحی و پیگیری
  correctiveAction: string;
  actionExecutor: string;
  deadlineType: ActionDeadlineType;
  deadlineSingleDate: string;
  deadlineStartDate: string;
  deadlineEndDate: string;
  followUpResponsible: string;
  finalResult: string;
  // پشتیبانی از رکوردهای قدیمی
  followUpNote: string;
}

export interface InsuranceItem {
  name: string;
  count: number;
}

export interface GistConfig {
  token: string;
  gistId: string;
  autoSync: boolean;
  lastSync: string;
}

export interface OperatorProfile {
  name: string;
  roleTitle: string;
  defaultWard: string;
  autoFillEnabled: boolean;
}

export interface AccessControlConfig {
  requirePinForModify: boolean;
  adminPinHash: string; // Stored PIN for admin unlock
}

export const SUBMISSION_METHODS: string[] = [
  'خط مستقیم (پیام، بله یا واتساپ)',
  'سامانه نظرسنجی',
  'صندوق رسیدگی به شکایات',
  'مراجعه حضوری',
  'تیم نظرسنجی',
];

export const WARDS: string[] = [
  'بخش ۱',
  'بخش ۲',
  'بخش ۳',
  'بخش ۴',
  'آی‌سی‌یو',
  'سی‌سی‌یو',
  'پست سی‌سی‌یو',
  'پست سی‌سی‌یو ستاره‌دار',
  'اطفال',
  'نوزادان',
  'زایشگاه',
  'آی‌سی‌یو قلب',
  'اورژانس',
  'درمانگاه',
];

export const ROLES: string[] = [
  'پزشک',
  'پرستار',
  'کمک بهیار',
  'داروخانه',
  'پرسنل تصویربرداری',
  'پرسنل اداری (پذیرش، ترخیص، ...)',
  'پرسنل آشپزخانه',
  'پرسنل خدماتی',
  'تأسیسات',
  'نگهبان',
];

export const PROCESS_ISSUES: string[] = [
  'مشکلات رفاهی و اقامتی (اتاق، تخت، تهویه، نظافت)',
  'مشکلات تغذیه‌ای و کیفیت غذا',
  'فرآیند پذیرش، نوبت‌دهی و ترخیص',
  'امور مالی، تعرفه و پوشش بیمه',
  'کمبود دارو یا ملزومات پزشکی',
  'تاخیر در ارائه خدمات تشخیصی یا درمانی',
  'خرابی تجهیزات و نواقص ساختمانی بخش',
  'سایر موارد',
];

export const ROLE_COLORS: string[] = [
  '#0d9488', // teal
  '#2563eb', // blue
  '#d97706', // amber
  '#7c3aed', // violet
  '#0284c7', // sky
  '#dc2626', // red
  '#059669', // emerald
  '#ea580c', // orange
  '#4f46e5', // indigo
  '#db2777', // pink
];

export const PROCESS_COLORS: string[] = [
  '#0891b2',
  '#d97706',
  '#4f46e5',
  '#059669',
  '#e11d48',
  '#7c3aed',
  '#ea580c',
  '#64748b',
];

export const PERSIAN_MONTHS: string[] = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export const PERSIAN_WEEKDAYS_SHORT: string[] = [
  'ش',
  'ی',
  'د',
  'س',
  'چ',
  'پ',
  'ج',
];

export const STATUS_CONFIG: Record<
  ComplaintStatus,
  {
    label: string;
    badgeClass: string;
    textClass: string;
    activeBtnClass: string;
    inactiveBtnClass: string;
    dotClass: string;
    barClass: string;
  }
> = {
  pending: {
    label: 'در انتظار بررسی',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    textClass: 'text-amber-700 dark:text-amber-400',
    activeBtnClass:
      'bg-amber-500 text-slate-950 border-amber-500 shadow-xs font-bold',
    inactiveBtnClass:
      'bg-amber-50/50 dark:bg-amber-950/25 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60 hover:border-amber-400',
    dotClass: 'bg-amber-500',
    barClass: 'bg-amber-500',
  },
  investigating: {
    label: 'در حال پیگیری',
    badgeClass:
      'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    textClass: 'text-blue-700 dark:text-blue-400',
    activeBtnClass:
      'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:text-slate-950 shadow-xs font-bold',
    inactiveBtnClass:
      'bg-blue-50/50 dark:bg-blue-950/25 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800/60 hover:border-blue-400',
    dotClass: 'bg-blue-500',
    barClass: 'bg-blue-500',
  },
  resolved: {
    label: 'اقدام اصلاحی انجام شد',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    activeBtnClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-slate-950 shadow-xs font-bold',
    inactiveBtnClass:
      'bg-emerald-50/50 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 hover:border-emerald-400',
    dotClass: 'bg-emerald-500',
    barClass: 'bg-emerald-500',
  },
};

export const SEVERITY_CONFIG: Record<
  ComplaintSeverity,
  {
    label: string;
    rank: number;
    textClass: string;
    dotClass: string;
    activeBtnClass: string;
    inactiveBtnClass: string;
    barClass: string;
  }
> = {
  no_priority: {
    label: 'بدون اولویت',
    rank: 1,
    textClass: 'text-slate-600 dark:text-slate-400',
    dotClass: 'bg-slate-400 dark:bg-slate-500',
    activeBtnClass:
      'bg-slate-700 text-white border-slate-700 dark:bg-slate-200 dark:text-slate-950 shadow-xs font-bold',
    inactiveBtnClass:
      'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400',
    barClass: 'bg-slate-500',
  },
  priority_1: {
    label: 'اولویت اول',
    rank: 2,
    textClass: 'text-blue-700 dark:text-blue-400',
    dotClass: 'bg-blue-500',
    activeBtnClass:
      'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:text-slate-950 shadow-xs font-bold',
    inactiveBtnClass:
      'bg-blue-50/40 dark:bg-blue-950/25 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800/60 hover:border-blue-400',
    barClass: 'bg-blue-500',
  },
  urgent: {
    label: 'فوری',
    rank: 3,
    textClass: 'text-amber-700 dark:text-amber-400',
    dotClass: 'bg-amber-500',
    activeBtnClass:
      'bg-amber-500 text-slate-950 border-amber-500 shadow-xs font-bold',
    inactiveBtnClass:
      'bg-amber-50/40 dark:bg-amber-950/25 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60 hover:border-amber-400',
    barClass: 'bg-amber-500',
  },
  immediate: {
    label: 'آنی',
    rank: 4,
    textClass: 'text-rose-700 dark:text-rose-400',
    dotClass: 'bg-rose-500',
    activeBtnClass:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:text-white shadow-xs font-bold',
    inactiveBtnClass:
      'bg-rose-50/40 dark:bg-rose-950/25 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60 hover:border-rose-400',
    barClass: 'bg-rose-500',
  },
};

export function normalizeSeverity(raw?: string): ComplaintSeverity {
  if (!raw) return 'no_priority';
  if (
    raw === 'no_priority' ||
    raw === 'priority_1' ||
    raw === 'urgent' ||
    raw === 'immediate'
  ) {
    return raw;
  }
  // سازگاری با مقادیر قبلی
  if (raw === 'normal') return 'no_priority';
  if (raw === 'important') return 'priority_1';
  if (raw === 'critical') return 'urgent';
  return 'no_priority';
}

export function normalizeStatus(raw?: string): ComplaintStatus {
  if (raw === 'pending' || raw === 'investigating' || raw === 'resolved') {
    return raw;
  }
  // سازگاری با پرونده‌های قدیمی دارای وضعیت «مختومه»
  if (raw === 'closed') return 'resolved';
  return 'pending';
}

export function hasNonEmptyValue(v?: string): boolean {
  return Boolean(v && v.trim() && v.trim() !== '—');
}

export function getRecordCorrectiveActionText(
  r: Pick<ComplaintRecord, 'correctiveAction' | 'followUpNote'>
): string {
  if (hasNonEmptyValue(r.correctiveAction)) return r.correctiveAction.trim();
  if (hasNonEmptyValue(r.followUpNote)) return r.followUpNote.trim();
  return '';
}

export function getDeadlineKind(
  record: Pick<
    ComplaintRecord,
    | 'deadlineType'
    | 'deadlineSingleDate'
    | 'deadlineStartDate'
    | 'deadlineEndDate'
  >
): 'single' | 'range' | 'none' {
  if (record.deadlineType === 'range') {
    if (
      hasNonEmptyValue(record.deadlineStartDate) ||
      hasNonEmptyValue(record.deadlineEndDate)
    ) {
      return 'range';
    }
    return 'none';
  }
  return hasNonEmptyValue(record.deadlineSingleDate) ? 'single' : 'none';
}

export type CorrectiveActionFilter =
  | 'ALL'
  | 'HAS_ACTION'
  | 'NO_ACTION'
  | 'HAS_EXECUTOR'
  | 'NO_EXECUTOR'
  | 'HAS_DEADLINE'
  | 'NO_DEADLINE'
  | 'HAS_FOLLOWUP_RESP'
  | 'NO_FOLLOWUP_RESP'
  | 'HAS_FINAL_RESULT'
  | 'NO_FINAL_RESULT';

export const CORRECTIVE_ACTION_FILTER_OPTIONS: {
  value: CorrectiveActionFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'همه پرونده‌ها (بدون فیلتر اقدام اصلاحی)' },
  { value: 'HAS_ACTION', label: 'دارای اقدام اصلاحی ثبت‌شده' },
  { value: 'NO_ACTION', label: 'فاقد اقدام اصلاحی' },
  { value: 'HAS_EXECUTOR', label: 'دارای مسئول اجرا' },
  { value: 'NO_EXECUTOR', label: 'فاقد مسئول اجرا' },
  { value: 'HAS_DEADLINE', label: 'دارای مهلت اجرا' },
  { value: 'NO_DEADLINE', label: 'فاقد مهلت اجرا' },
  { value: 'HAS_FOLLOWUP_RESP', label: 'دارای مسئول پیگیری اقدام' },
  { value: 'NO_FOLLOWUP_RESP', label: 'فاقد مسئول پیگیری اقدام' },
  { value: 'HAS_FINAL_RESULT', label: 'دارای نتیجه نهایی' },
  { value: 'NO_FINAL_RESULT', label: 'فاقد نتیجه نهایی' },
];

export function matchesCorrectiveActionFilter(
  r: ComplaintRecord,
  filter: CorrectiveActionFilter
): boolean {
  switch (filter) {
    case 'HAS_ACTION':
      return Boolean(getRecordCorrectiveActionText(r));
    case 'NO_ACTION':
      return !getRecordCorrectiveActionText(r);
    case 'HAS_EXECUTOR':
      return hasNonEmptyValue(r.actionExecutor);
    case 'NO_EXECUTOR':
      return !hasNonEmptyValue(r.actionExecutor);
    case 'HAS_DEADLINE':
      return getDeadlineKind(r) !== 'none';
    case 'NO_DEADLINE':
      return getDeadlineKind(r) === 'none';
    case 'HAS_FOLLOWUP_RESP':
      return hasNonEmptyValue(r.followUpResponsible);
    case 'NO_FOLLOWUP_RESP':
      return !hasNonEmptyValue(r.followUpResponsible);
    case 'HAS_FINAL_RESULT':
      return hasNonEmptyValue(r.finalResult);
    case 'NO_FINAL_RESULT':
      return !hasNonEmptyValue(r.finalResult);
    default:
      return true;
  }
}

export function formatActionDeadline(
  record: Pick<
    ComplaintRecord,
    | 'deadlineType'
    | 'deadlineSingleDate'
    | 'deadlineStartDate'
    | 'deadlineEndDate'
  >
): string {
  const clean = (v?: string) => (v && v !== '—' ? v.trim() : '');
  if (record.deadlineType === 'range') {
    const s = clean(record.deadlineStartDate);
    const e = clean(record.deadlineEndDate);
    if (s && e) return `از ${s} تا ${e}`;
    if (s) return `از ${s}`;
    if (e) return `تا ${e}`;
    return '—';
  }
  const single = clean(record.deadlineSingleDate);
  return single ? `${single} (تک تاریخ)` : '—';
}

export const STORAGE_KEYS = {
  RECORDS: 'HOSP_PWA_COMPLAINTS_V4',
  SEQ: 'HOSP_PWA_SEQ_V4',
  INS_MENU: 'HOSP_PWA_INSURANCE_MENU_V4',
  DELETED_IDS: 'HOSP_PWA_DELETED_IDS_V4',
  GIST_CONFIG: 'HOSP_PWA_GIST_CONFIG_V4',
  THEME: 'HOSP_PWA_THEME_V4',
  DRAFT: 'HOSP_PWA_FORM_DRAFT_V5',
  OPERATOR: 'HOSP_PWA_OPERATOR_PROFILE_V5',
  ACCESS_CONTROL: 'HOSP_PWA_ACCESS_CONTROL_V5',
};

export const GIST_FILENAME = 'hospital_complaints_db.json';

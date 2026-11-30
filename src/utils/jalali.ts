import { STORAGE_KEYS } from '../types';

export function toEnDigits(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return '';
  return String(input)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function toFaDigits(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return '';
  return String(input).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/**
 * تشخیص دقیق سال کبیسه هجری شمسی (جلالی)
 */
export function isJalaliLeapYear(jy: number): boolean {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178,
  ];
  let jp = breaks[0];
  let jump = 0;
  for (let i = 1; i < breaks.length; i++) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    jp = jm;
  }
  let n = jy - jp;
  if (jump - n < 6) {
    n = n - jump + Math.floor((jump + 4) / 33) * 33;
  }
  let leap = (((n + 1) % 33) - 1) % 4;
  if (leap === -1) leap = 4;
  return leap === 0;
}

/**
 * تعداد دقیق روزهای هر ماه شمسی با احتساب سال کبیسه در اسفندماه
 */
export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm >= 1 && jm <= 6) return 31;
  if (jm >= 7 && jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

/**
 * تبدیل تاریخ جلالی به میلادی برای محاسبه روز هفته (شنبه = ۰ تا جمعه = ۶)
 */
export function jalaliToGregorian(
  jy: number,
  jm: number,
  jd: number
): { gy: number; gm: number; gd: number } {
  const jyAdj = jy - (jy > 979 ? 979 : 0);
  let gy = jy > 979 ? 1600 : 621;
  let days =
    365 * jyAdj +
    Math.floor(jyAdj / 33) * 8 +
    Math.floor(((jyAdj % 33) + 3) / 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  gy += 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const isGregLeap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const sal_a = [
    0,
    31,
    isGregLeap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  let gm = 0;
  for (gm = 1; gm <= 12; gm++) {
    const v = sal_a[gm];
    if (gd <= v) break;
    gd -= v;
  }
  return { gy, gm, gd };
}

/**
 * اندیس روز هفته در تقویم ایرانی: شنبه = ۰، یکشنبه = ۱، ...، جمعه = ۶
 */
export function getJalaliWeekdayOffset(
  jy: number,
  jm: number,
  jd = 1
): number {
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, jd);
  const gDate = new Date(gy, gm - 1, gd);
  const jsDay = gDate.getDay(); // Sunday = 0 .. Saturday = 6
  return (jsDay + 1) % 7;
}

export interface PersianNowParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  fullText: string;
  dateOnlyText: string;
  ymEn: string;
}

export function getPersianNowParts(): PersianNowParts {
  const now = new Date();
  const yFa = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(now);
  const mFa = new Intl.DateTimeFormat('fa-IR', { month: '2-digit' }).format(
    now
  );
  const dFa = new Intl.DateTimeFormat('fa-IR', { day: '2-digit' }).format(now);
  const hEn = now.getHours();
  const minEn = now.getMinutes();
  const hFa = toFaDigits(String(hEn).padStart(2, '0'));
  const minFa = toFaDigits(String(minEn).padStart(2, '0'));

  const year = parseInt(toEnDigits(yFa), 10) || 1405;
  const month = parseInt(toEnDigits(mFa), 10) || 8;
  const day = parseInt(toEnDigits(dFa), 10) || 18;

  return {
    year,
    month,
    day,
    hour: hEn,
    minute: minEn,
    fullText: `${yFa}/${mFa}/${dFa} - ساعت ${hFa}:${minFa}`,
    dateOnlyText: `${yFa}/${mFa}/${dFa}`,
    ymEn: `${year}${String(month).padStart(2, '0')}`,
  };
}

export function generateSerialPreview(): string {
  const { ymEn } = getPersianNowParts();
  const seq = parseInt(localStorage.getItem(STORAGE_KEYS.SEQ) || '100', 10) + 1;
  const chk = Math.floor(10 + Math.random() * 89);
  return `CMP-${ymEn}-${String(seq).padStart(4, '0')}-${chk}`;
}

export type ShiftCategory = 'morning' | 'evening' | 'night' | 'unspecified';

/**
 * استخراج دقیق شیفت کاری صرفاً بر اساس زمان وقوع اتفاق (بدون پیش‌فرض کاذب ۱۰ صبح)
 * صبح: ۰۷:۰۰ (۴۲۰) تا ۱۳:۳۰ (۸۱۰)
 * عصر: ۱۳:۳۰ (۸۱۰) تا ۱۹:۳۰ (۱۱۷۰)
 * شب: ۱۹:۳۰ تا ۰۷:۰۰ صبح
 */
export function extractShiftFromIncident(
  incidentDateTime?: string
): ShiftCategory {
  if (!incidentDateTime || incidentDateTime === '—') {
    return 'unspecified';
  }
  const src = toEnDigits(incidentDateTime);
  const m = src.match(/(\d{1,2}):(\d{1,2})/);
  if (!m) return 'unspecified';

  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h >= 24 || min < 0 || min >= 60) {
    return 'unspecified';
  }

  const totalMins = h * 60 + min;
  if (totalMins >= 420 && totalMins < 810) return 'morning';
  if (totalMins >= 810 && totalMins < 1170) return 'evening';
  return 'night';
}

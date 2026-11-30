import React, { useEffect, useState } from 'react';
import { Calendar, Clock, RotateCcw, Trash2, X } from 'lucide-react';
import { PERSIAN_MONTHS, PERSIAN_WEEKDAYS_SHORT } from '../types';
import {
  getJalaliMonthLength,
  getJalaliWeekdayOffset,
  getPersianNowParts,
  isJalaliLeapYear,
  toEnDigits,
  toFaDigits,
} from '../utils/jalali';

interface DateTimePickerModalProps {
  isOpen: boolean;
  title: string;
  initialValue: string;
  includeTime: boolean;
  isBirthDate: boolean;
  allowClear: boolean;
  onConfirm: (formattedValue: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export const DateTimePickerModal: React.FC<DateTimePickerModalProps> = ({
  isOpen,
  title,
  initialValue,
  includeTime,
  isBirthDate,
  allowClear,
  onConfirm,
  onClear,
  onClose,
}) => {
  const now = getPersianNowParts();
  const [year, setYear] = useState<number>(isBirthDate ? 1365 : now.year);
  const [month, setMonth] = useState<number>(now.month);
  const [day, setDay] = useState<number>(now.day);
  const [hour, setHour] = useState<number>(now.hour);
  const [minute, setMinute] = useState<number>(now.minute);

  useEffect(() => {
    if (!isOpen) return;
    const currentNow = getPersianNowParts();
    let y = isBirthDate ? 1365 : currentNow.year;
    let m = currentNow.month;
    let d = currentNow.day;
    let h = currentNow.hour;
    let min = currentNow.minute;

    const clean = toEnDigits(initialValue || '');
    const dMatch = clean.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
    if (dMatch) {
      y = parseInt(dMatch[1], 10);
      m = parseInt(dMatch[2], 10);
      d = parseInt(dMatch[3], 10);
    }
    const tMatch = clean.match(/(\d{1,2}):(\d{1,2})/);
    if (tMatch) {
      h = parseInt(tMatch[1], 10);
      min = parseInt(tMatch[2], 10);
    }

    const maxD = getJalaliMonthLength(y, m);
    if (d > maxD) d = maxD;

    setYear(y);
    setMonth(m);
    setDay(d);
    setHour(h);
    setMinute(min);
  }, [isOpen, initialValue, isBirthDate]);

  if (!isOpen) return null;

  const startYear = isBirthDate ? 1300 : now.year - 10;
  const endYear = isBirthDate ? now.year : now.year + 1;
  const years: number[] = [];
  for (let y = endYear; y >= startYear; y--) {
    years.push(y);
  }

  const maxDaysInMonth = getJalaliMonthLength(year, month);
  const clampedDay = Math.min(day, maxDaysInMonth);
  const weekdayOffset = getJalaliWeekdayOffset(year, month, 1);
  const isLeap = isJalaliLeapYear(year);

  const formatOutput = (
    yVal = year,
    mVal = month,
    dVal = clampedDay,
    hVal = hour,
    minVal = minute
  ) => {
    const yStr = toFaDigits(yVal);
    const mStr = toFaDigits(String(mVal).padStart(2, '0'));
    const dStr = toFaDigits(String(dVal).padStart(2, '0'));
    if (!includeTime) {
      return `${yStr}/${mStr}/${dStr}`;
    }
    const hStr = toFaDigits(String(hVal).padStart(2, '0'));
    const minStr = toFaDigits(String(minVal).padStart(2, '0'));
    return `${yStr}/${mStr}/${dStr} - ساعت ${hStr}:${minStr}`;
  };

  const handleSetToday = () => {
    const c = getPersianNowParts();
    setYear(c.year);
    setMonth(c.month);
    setDay(c.day);
    setHour(c.hour);
    setMinute(c.minute);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تقویم رسمی هجری شمسی ·{' '}
              {isLeap
                ? 'سال کبیسه (اسفند ۳۰ روزه)'
                : 'سال عادی (اسفند ۲۹ روزه)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:border-teal-500 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Preview Bar */}
        <div className="flex items-center justify-between rounded-xl bg-teal-50/90 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/70 px-3.5 py-2.5 mb-3.5">
          <div>
            <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
              مقدار انتخاب‌شده:
            </div>
            <div className="text-sm font-bold text-teal-950 dark:text-teal-100 tabular-nums mt-0.5">
              {formatOutput()}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSetToday}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 px-2.5 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>هم‌اکنون / امروز</span>
          </button>
        </div>

        {/* Year & Month Selectors */}
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              سال شمسی
            </label>
            <select
              value={year}
              onChange={(e) => {
                const nextY = parseInt(e.target.value, 10);
                setYear(nextY);
                const maxD = getJalaliMonthLength(nextY, month);
                if (day > maxD) setDay(maxD);
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none tabular-nums"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {toFaDigits(y)} {isJalaliLeapYear(y) ? '(کبیسه)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              ماه
            </label>
            <select
              value={month}
              onChange={(e) => {
                const nextM = parseInt(e.target.value, 10);
                setMonth(nextM);
                const maxD = getJalaliMonthLength(year, nextM);
                if (day > maxD) setDay(maxD);
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            >
              {PERSIAN_MONTHS.map((mName, idx) => (
                <option key={mName} value={idx + 1}>
                  {toFaDigits(idx + 1)} - {mName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Weekday Headers & Days Grid */}
        <div className="mb-3.5">
          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {PERSIAN_WEEKDAYS_SHORT.map((w, idx) => (
              <div
                key={w}
                className={`text-[11px] font-bold py-1 ${
                  idx === 6
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: weekdayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-9" />
            ))}
            {Array.from({ length: maxDaysInMonth }).map((_, idx) => {
              const dNum = idx + 1;
              const isSelected = dNum === clampedDay;
              const isToday =
                year === now.year && month === now.month && dNum === now.day;
              return (
                <button
                  key={dNum}
                  type="button"
                  onClick={() => setDay(dNum)}
                  className={`h-9 rounded-lg text-xs font-bold tabular-nums transition-colors flex items-center justify-center border ${
                    isSelected
                      ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-600 dark:border-teal-400 shadow-xs'
                      : isToday
                      ? 'border-teal-500/70 bg-teal-50/50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:border-teal-500'
                  }`}
                >
                  {toFaDigits(dNum)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Selector */}
        {includeTime && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 mb-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                <span>تنظیم ساعت و دقیقه</span>
              </span>
              <span className="text-[11px] text-slate-500">۲۴ ساعته</span>
            </div>
            <div
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5"
              dir="ltr"
            >
              <select
                value={hour}
                onChange={(e) => setHour(parseInt(e.target.value, 10))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 px-2.5 text-center text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums"
              >
                {Array.from({ length: 24 }).map((_, h) => (
                  <option key={h} value={h}>
                    {toFaDigits(String(h).padStart(2, '0'))} ساعت
                  </option>
                ))}
              </select>
              <span className="text-lg font-bold text-slate-500">:</span>
              <select
                value={minute}
                onChange={(e) => setMinute(parseInt(e.target.value, 10))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 px-2.5 text-center text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums"
              >
                {Array.from({ length: 60 }).map((_, m) => (
                  <option key={m} value={m}>
                    {toFaDigits(String(m).padStart(2, '0'))} دقیقه
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onConfirm(formatOutput())}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-sm py-2.5 px-4 transition-colors cursor-pointer"
          >
            <Calendar className="h-4 w-4" />
            <span>تایید و درج</span>
          </button>
          {allowClear && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-300 text-slate-700 dark:text-slate-300 font-semibold text-xs py-2.5 px-3 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>پاک کردن</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs py-2.5 px-3.5 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};

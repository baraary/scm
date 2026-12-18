import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  Printer,
  RotateCcw,
  Shield,
  Users,
} from 'lucide-react';
import {
  ComplaintRecord,
  ComplaintSeverity,
  ComplaintStatus,
  CORRECTIVE_ACTION_FILTER_OPTIONS,
  CorrectiveActionFilter,
  getDeadlineKind,
  getRecordCorrectiveActionText,
  hasNonEmptyValue,
  matchesCorrectiveActionFilter,
  normalizeSeverity,
  normalizeStatus,
  PERSIAN_MONTHS,
  PROCESS_COLORS,
  PROCESS_ISSUES,
  ROLE_COLORS,
  ROLES,
  SEVERITY_CONFIG,
  STATUS_CONFIG,
  SUBMISSION_METHODS,
  WARDS,
} from '../types';
import {
  extractShiftFromIncident,
  getPersianNowParts,
  toEnDigits,
  toFaDigits,
} from '../utils/jalali';

interface StatsDashboardProps {
  records: ComplaintRecord[];
  onExportStatsExcel: (
    filteredRecords: ComplaintRecord[],
    periodLabel: string
  ) => void;
  onExportCorrectiveActionsExcel: (
    filteredRecords: ComplaintRecord[],
    periodLabel: string
  ) => void;
  onPrintStats: (
    filteredRecords: ComplaintRecord[],
    periodLabel: string
  ) => void;
}

function parseRecordJalaliYearMonth(r: ComplaintRecord): {
  year: number | null;
  month: number | null;
} {
  // Check serial first (e.g. CMP-140508-0101-42) or registerDateTime / incidentDateTime
  const src = toEnDigits(
    `${r.registerDateTime || ''} ${r.incidentDateTime || ''} ${r.visitDate || ''}`
  );
  const m = src.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (m) {
    return {
      year: parseInt(m[1], 10),
      month: parseInt(m[2], 10),
    };
  }
  const serMatch = toEnDigits(r.serial || '').match(/CMP-(\d{4})(\d{2})/);
  if (serMatch) {
    return {
      year: parseInt(serMatch[1], 10),
      month: parseInt(serMatch[2], 10),
    };
  }
  return { year: null, month: null };
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({
  records,
  onExportStatsExcel,
  onExportCorrectiveActionsExcel,
  onPrintStats,
}) => {
  const nowParts = getPersianNowParts();
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('ALL'); // 'ALL', '1'..'12', or 'S1'..'S4'
  const [correctiveFilter, setCorrectiveFilter] =
    useState<CorrectiveActionFilter>('ALL');

  // Collect available Jalali years from records + current year
  const availableYears = useMemo(() => {
    const set = new Set<number>([
      nowParts.year,
      nowParts.year - 1,
      nowParts.year - 2,
    ]);
    records.forEach((r) => {
      const { year } = parseRecordJalaliYearMonth(r);
      if (year && year >= 1390 && year <= 1450) set.add(year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [records, nowParts.year]);

  // Filter records by selected Jalali year, month/season & corrective action filter
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (!matchesCorrectiveActionFilter(r, correctiveFilter)) return false;
      if (selectedYear === 'ALL' && selectedPeriod === 'ALL') return true;
      const { year, month } = parseRecordJalaliYearMonth(r);

      if (selectedYear !== 'ALL') {
        if (year !== parseInt(selectedYear, 10)) return false;
      }

      if (selectedPeriod !== 'ALL') {
        if (!month) return false;
        if (selectedPeriod === 'S1') return month >= 1 && month <= 3;
        if (selectedPeriod === 'S2') return month >= 4 && month <= 6;
        if (selectedPeriod === 'S3') return month >= 7 && month <= 9;
        if (selectedPeriod === 'S4') return month >= 10 && month <= 12;
        return month === parseInt(selectedPeriod, 10);
      }

      return true;
    });
  }, [records, selectedYear, selectedPeriod, correctiveFilter]);

  const periodLabel = useMemo(() => {
    const yLbl =
      selectedYear === 'ALL'
        ? 'همه سال‌ها'
        : `سال ${toFaDigits(selectedYear)}`;
    let mLbl = 'کل ماه‌ها';
    if (selectedPeriod === 'S1') mLbl = 'فصل بهار';
    else if (selectedPeriod === 'S2') mLbl = 'فصل تابستان';
    else if (selectedPeriod === 'S3') mLbl = 'فصل پاییز';
    else if (selectedPeriod === 'S4') mLbl = 'فصل زمستان';
    else if (selectedPeriod !== 'ALL') {
      const idx = parseInt(selectedPeriod, 10) - 1;
      if (PERSIAN_MONTHS[idx]) mLbl = PERSIAN_MONTHS[idx];
    }
    const caLbl =
      correctiveFilter !== 'ALL'
        ? ` (${
            CORRECTIVE_ACTION_FILTER_OPTIONS.find(
              (o) => o.value === correctiveFilter
            )?.label || ''
          })`
        : '';
    return `${yLbl} - ${mLbl}${caLbl}`;
  }, [selectedYear, selectedPeriod, correctiveFilter]);

  const total = filteredRecords.length;

  const wCounts: Record<string, number> = {};
  WARDS.forEach((w) => (wCounts[w] = 0));

  const rCounts: Record<string, number> = {};
  ROLES.forEach((r) => (rCounts[r] = 0));

  const pCounts: Record<string, number> = {};
  PROCESS_ISSUES.forEach((p) => (pCounts[p] = 0));

  const statusCounts: Record<ComplaintStatus, number> = {
    pending: 0,
    investigating: 0,
    resolved: 0,
  };

  const severityCounts: Record<ComplaintSeverity, number> = {
    no_priority: 0,
    priority_1: 0,
    urgent: 0,
    immediate: 0,
  };

  const methodCounts: Record<string, number> = {};
  SUBMISSION_METHODS.forEach((m) => (methodCounts[m] = 0));
  let unspecifiedMethodCnt = 0;

  let withCorrectiveActionCnt = 0;
  let withExecutorCnt = 0;
  let withDeadlineCnt = 0;
  let deadlineSingleCnt = 0;
  let deadlineRangeCnt = 0;
  let withFollowUpRespCnt = 0;
  let withFinalResultCnt = 0;
  const executorMap = new Map<string, number>();
  const followUpRespMap = new Map<string, number>();

  let totalRoleMentions = 0;
  let totalProcessMentions = 0;
  let shiftMorning = 0;
  let shiftEvening = 0;
  let shiftNight = 0;
  let shiftUnspecified = 0;

  filteredRecords.forEach((item) => {
    if (wCounts[item.ward] !== undefined) wCounts[item.ward]++;

    if (
      item.submissionMethod &&
      methodCounts[item.submissionMethod] !== undefined
    ) {
      methodCounts[item.submissionMethod]++;
    } else {
      unspecifiedMethodCnt++;
    }

    (item.staffRoles || []).forEach((r) => {
      if (rCounts[r] !== undefined) {
        rCounts[r]++;
        totalRoleMentions++;
      }
    });

    (item.processIssues || []).forEach((p) => {
      if (pCounts[p] !== undefined) {
        pCounts[p]++;
        totalProcessMentions++;
      }
    });

    const st = normalizeStatus(item.status);
    if (statusCounts[st] !== undefined) {
      statusCounts[st]++;
    }

    const sev = normalizeSeverity(item.severity);
    if (severityCounts[sev] !== undefined) {
      severityCounts[sev]++;
    }

    if (getRecordCorrectiveActionText(item)) {
      withCorrectiveActionCnt++;
    }
    if (hasNonEmptyValue(item.actionExecutor)) {
      withExecutorCnt++;
      const key = item.actionExecutor.trim();
      executorMap.set(key, (executorMap.get(key) || 0) + 1);
    }
    const dlKind = getDeadlineKind(item);
    if (dlKind === 'single') {
      deadlineSingleCnt++;
      withDeadlineCnt++;
    } else if (dlKind === 'range') {
      deadlineRangeCnt++;
      withDeadlineCnt++;
    }
    if (hasNonEmptyValue(item.followUpResponsible)) {
      withFollowUpRespCnt++;
      const key = item.followUpResponsible.trim();
      followUpRespMap.set(key, (followUpRespMap.get(key) || 0) + 1);
    }
    if (hasNonEmptyValue(item.finalResult)) {
      withFinalResultCnt++;
    }

    const shift = extractShiftFromIncident(item.incidentDateTime);
    if (shift === 'morning') shiftMorning++;
    else if (shift === 'evening') shiftEvening++;
    else if (shift === 'night') shiftNight++;
    else shiftUnspecified++;
  });

  const activeWardsCount = Object.values(wCounts).filter((v) => v > 0).length;
  const topW = Object.entries(wCounts).sort((a, b) => b[1] - a[1]);
  const topR = Object.entries(rCounts).sort((a, b) => b[1] - a[1]);
  const topP = Object.entries(pCounts).sort((a, b) => b[1] - a[1]);
  const topMethods = Object.entries(methodCounts).sort((a, b) => b[1] - a[1]);
  const topExecutors = Array.from(executorMap.entries()).sort(
    (a, b) => b[1] - a[1]
  );
  const topFollowUps = Array.from(followUpRespMap.entries()).sort(
    (a, b) => b[1] - a[1]
  );

  const resolvedCount = statusCounts.resolved;
  const pctResolved = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;

  const maxW = Math.max(1, ...Object.values(wCounts));
  const maxR = Math.max(1, ...Object.values(rCounts));
  const maxP = Math.max(1, ...Object.values(pCounts));

  // Build SVG Donut segments for Staff Roles
  let donutOffset = 25;
  const donutSegments = ROLES.map((role, idx) => {
    const cnt = rCounts[role] || 0;
    if (cnt <= 0 || totalRoleMentions <= 0) return null;
    const pct = (cnt / totalRoleMentions) * 100;
    const dash = `${pct} ${100 - pct}`;
    const currentOffset = donutOffset;
    donutOffset = (donutOffset - pct + 100) % 100;
    return {
      role,
      cnt,
      pct,
      dash,
      offset: currentOffset,
      color: ROLE_COLORS[idx % ROLE_COLORS.length],
    };
  }).filter(Boolean);

  const totalWithIncidentTime = shiftMorning + shiftEvening + shiftNight;

  return (
    <div className="space-y-4">
      {/* Top Header + Jalali Date Range Filter Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              داشبورد هوشمند آمارگیری و تحلیل خطاهای بیمارستانی
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              بازه زمانی فعال:{' '}
              <strong className="text-teal-700 dark:text-teal-300">
                {periodLabel}
              </strong>{' '}
              ({toFaDigits(total)} پرونده از کل {toFaDigits(records.length)}{' '}
              پرونده)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onPrintStats(filteredRecords, periodLabel)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>چاپ / خروجی PDF آمار</span>
            </button>
            <button
              type="button"
              onClick={() => onExportStatsExcel(filteredRecords, periodLabel)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>خروجی اکسل ۵ شیته آمار (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onExportCorrectiveActionsExcel(filteredRecords, periodLabel)
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-200 px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>اکسل اقدام‌های اصلاحی (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* Jalali Date Range & Corrective Action Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
              فیلتر سال شمسی
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none tabular-nums"
            >
              <option value="ALL">همه سال‌ها</option>
              {availableYears.map((y) => (
                <option key={y} value={String(y)}>
                  سال {toFaDigits(y)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
              فیلتر ماه یا فصل شمسی
            </label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            >
              <option value="ALL">همه ماه‌ها و فصول</option>
              <optgroup label="فصل‌های سال">
                <option value="S1">فصل بهار (فروردین تا خرداد)</option>
                <option value="S2">فصل تابستان (تیر تا شهریور)</option>
                <option value="S3">فصل پاییز (مهر تا آذر)</option>
                <option value="S4">فصل زمستان (دی تا اسفند)</option>
              </optgroup>
              <optgroup label="ماه‌های سال شمسی">
                {PERSIAN_MONTHS.map((mName, idx) => (
                  <option key={mName} value={String(idx + 1)}>
                    {toFaDigits(idx + 1)} - {mName}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Quick Period Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedYear(String(nowParts.year));
                setSelectedPeriod(String(nowParts.month));
              }}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 py-2 px-2.5 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>همین ماه ({PERSIAN_MONTHS[nowParts.month - 1]})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedYear(String(nowParts.year));
                setSelectedPeriod('ALL');
              }}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 py-2 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-teal-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>امسال ({toFaDigits(nowParts.year)})</span>
            </button>
            {(selectedYear !== 'ALL' ||
              selectedPeriod !== 'ALL' ||
              correctiveFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedYear('ALL');
                  setSelectedPeriod('ALL');
                  setCorrectiveFilter('ALL');
                }}
                title="پاک کردن فیلترها"
                className="inline-flex items-center justify-center rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-2 text-rose-600 dark:text-rose-300 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
              فیلتر بر اساس آیتم اقدام اصلاحی
            </label>
            <select
              value={correctiveFilter}
              onChange={(e) =>
                setCorrectiveFilter(e.target.value as CorrectiveActionFilter)
              }
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            >
              {CORRECTIVE_ACTION_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              گزارش‌های این بازه زمانی
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {toFaDigits(total)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {total > 0
                ? `${toFaDigits(
                    severityCounts.immediate + severityCounts.urgent
                  )} آنی/فوری · ${toFaDigits(activeWardsCount)} بخش فعال`
                : 'پرونده‌ای در این بازه ثبت نشده'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 shrink-0">
            <ClipboardList className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              بخش دارای بیشترین گزارش
            </div>
            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
              {total > 0 && topW[0][1] > 0 ? topW[0][0] : '—'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {total > 0 && topW[0][1] > 0
                ? `${toFaDigits(topW[0][1])} گزارش (${toFaDigits(
                    Math.round((topW[0][1] / total) * 100)
                  )}% کل بیمارستان)`
                : 'بدون داده'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              پرتکرارترین رده شغلی
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
              {totalRoleMentions > 0 && topR[0][1] > 0 ? topR[0][0] : '—'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {totalRoleMentions > 0 && topR[0][1] > 0
                ? `${toFaDigits(topR[0][1])} مورد (${toFaDigits(
                    Math.round((topR[0][1] / totalRoleMentions) * 100)
                  )}% کل رده‌ها)`
                : 'بدون انتخاب رده شغلی'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              پرتکرارترین مشکل فرآیندی
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 line-clamp-1">
              {totalProcessMentions > 0 && topP[0][1] > 0 ? topP[0][0] : '—'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {totalProcessMentions > 0 && topP[0][1] > 0
                ? `${toFaDigits(topP[0][1])} مورد از مجموع ${toFaDigits(
                    totalProcessMentions
                  )} مورد فرآیندی`
                : 'بدون مورد فرآیندی'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              پرتکرارترین روش ثبت اولیه
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 line-clamp-1">
              {topMethods.length > 0 && topMethods[0][1] > 0
                ? topMethods[0][0]
                : '—'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {topMethods.length > 0 && topMethods[0][1] > 0
                ? `${toFaDigits(topMethods[0][1])} مورد (${toFaDigits(
                    Math.round((topMethods[0][1] / total) * 100)
                  )}% کل پرونده‌ها)`
                : 'بدون روش ثبت‌شده'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
            <Shield className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              نرخ رسیدگی و اقدام اصلاحی
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {toFaDigits(pctResolved)}%
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {toFaDigits(resolvedCount)} اقدام اصلاحی انجام‌شده ·{' '}
              {toFaDigits(statusCounts.pending + statusCounts.investigating)} در
              جریان
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Row 1: Donut Chart (10 Roles) + Incident Shift & Workflow Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Donut Chart */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            نمودار حلقه‌ای سهم ۱۰ رده شغلی (شامل داروخانه و تأسیسات)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            توزیع درصدی موارد ثبت‌شده برای هر رده شغلی بیمارستان
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr] items-center gap-4">
            <div className="relative mx-auto flex h-[170px] w-[170px] items-center justify-center">
              <svg width="170" height="170" viewBox="0 0 42 42">
                <circle
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeWidth="5.5"
                />
                {donutSegments.map(
                  (seg) =>
                    seg && (
                      <circle
                        key={seg.role}
                        cx="21"
                        cy="21"
                        r="15.915"
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="5.5"
                        strokeDasharray={seg.dash}
                        strokeDashoffset={seg.offset}
                      />
                    )
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {toFaDigits(totalRoleMentions)}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  مورد رده شغلی
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {ROLES.map((role, idx) => {
                const cnt = rCounts[role] || 0;
                const pct =
                  totalRoleMentions > 0
                    ? Math.round((cnt / totalRoleMentions) * 100)
                    : 0;
                const color = ROLE_COLORS[idx % ROLE_COLORS.length];
                return (
                  <div
                    key={role}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800/60 last:border-none"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {role}
                      </span>
                    </div>
                    <span className="font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                      {toFaDigits(cnt)} ({toFaDigits(pct)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Shift, Severity & Workflow Status Breakdown */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              تحلیل شیفت وقوع، شدت خطا و وضعیت پیگیری
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3.5">
              محاسبه شیفت صرفاً بر اساس «ساعت وقوع ثبت‌شده»
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 text-center">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  شیفت صبح
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  ۰۷:۰۰ تا ۱۳:۳۰
                </div>
                <div className="text-base font-bold text-teal-600 dark:text-teal-400 tabular-nums mt-1">
                  {toFaDigits(shiftMorning)} مورد
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {totalWithIncidentTime > 0
                    ? `${toFaDigits(
                        Math.round((shiftMorning / totalWithIncidentTime) * 100)
                      )}% زمان‌دارها`
                    : '۰%'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 text-center">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  شیفت عصر
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  ۱۳:۳۰ تا ۱۹:۳۰
                </div>
                <div className="text-base font-bold text-blue-600 dark:text-blue-400 tabular-nums mt-1">
                  {toFaDigits(shiftEvening)} مورد
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {totalWithIncidentTime > 0
                    ? `${toFaDigits(
                        Math.round((shiftEvening / totalWithIncidentTime) * 100)
                      )}% زمان‌دارها`
                    : '۰%'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 text-center">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  شیفت شب
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  ۱۹:۳۰ تا ۰۷:۰۰
                </div>
                <div className="text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
                  {toFaDigits(shiftNight)} مورد
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {totalWithIncidentTime > 0
                    ? `${toFaDigits(
                        Math.round((shiftNight / totalWithIncidentTime) * 100)
                      )}% زمان‌دارها`
                    : '۰%'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 text-center">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  فاقد ساعت وقوع
                </div>
                <div className="text-[10px] text-slate-500">ثبت‌نشده</div>
                <div className="text-base font-bold text-slate-600 dark:text-slate-400 tabular-nums mt-1">
                  {toFaDigits(shiftUnspecified)} مورد
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {total > 0
                    ? `${toFaDigits(
                        Math.round((shiftUnspecified / total) * 100)
                      )}% کل`
                    : '۰%'}
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Status & Severity Bars */}
          <div className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-3.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 flex-wrap gap-1">
              <span>توزیع وضعیت پیگیری</span>
              <span className="text-[11px] font-semibold text-slate-500">
                آنی: {toFaDigits(severityCounts.immediate)} · فوری:{' '}
                {toFaDigits(severityCounts.urgent)} · اولویت اول:{' '}
                {toFaDigits(severityCounts.priority_1)} · بدون اولویت:{' '}
                {toFaDigits(severityCounts.no_priority)}
              </span>
            </div>
            {(Object.keys(STATUS_CONFIG) as ComplaintStatus[]).map((st) => {
              const c = statusCounts[st] || 0;
              const p = total > 0 ? Math.round((c / total) * 100) : 0;
              const cfg = STATUS_CONFIG[st];
              return (
                <div key={st} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1.5 ${cfg.textClass}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${cfg.dotClass}`} />
                      <span>وضعیت: {cfg.label}</span>
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {toFaDigits(c)} پرونده ({toFaDigits(p)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${cfg.barClass}`}
                      style={{ width: `${p}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {total > 0 && (
              <div className="pt-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>
                  دارای اقدام اصلاحی: {toFaDigits(withCorrectiveActionCnt)} مورد
                </span>
                <span>
                  دارای نتیجه نهایی: {toFaDigits(withFinalResultCnt)} مورد
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 1.5: Submission Methods (5 Channels) + 4-Level Priority & Corrective Action Plan Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Submission Methods Breakdown */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            توزیع روش ثبت اولیه شکایت (۵ کانال ارتباطی)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            فراوانی پرونده‌ها به تفکیک درگاه دریافت گزارش و شکایت
          </p>
          <div className="space-y-3">
            {SUBMISSION_METHODS.map((method) => {
              const c = methodCounts[method] || 0;
              const p = total > 0 ? Math.round((c / total) * 100) : 0;
              return (
                <div key={method} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    <span>{method}</span>
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      {toFaDigits(c)} مورد ({toFaDigits(p)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all"
                      style={{ width: `${p}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {unspecifiedMethodCnt > 0 && (
              <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800/70">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>ثبت‌نشده / پرونده‌های قدیمی</span>
                  <span>
                    {toFaDigits(unspecifiedMethodCnt)} مورد (
                    {toFaDigits(
                      total > 0
                        ? Math.round((unspecifiedMethodCnt / total) * 100)
                        : 0
                    )}
                    %)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4-Level Priority & Corrective Action Plan Progress */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              توزیع ۴ سطح اولویت و شاخص‌های برنامه اقدام اصلاحی
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3.5">
              تفکیک اولویت‌ها (آنی، فوری، اولویت اول، بدون اولویت) و وضعیت تکمیل فیلدهای اقدام اصلاحی
            </p>

            {/* 4-Level Priority Bars */}
            <div className="space-y-2.5 mb-4">
              {(
                ['immediate', 'urgent', 'priority_1', 'no_priority'] as const
              ).map((sevKey) => {
                const cfg = SEVERITY_CONFIG[sevKey];
                const c = severityCounts[sevKey] || 0;
                const p = total > 0 ? Math.round((c / total) * 100) : 0;
                return (
                  <div key={sevKey} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1.5 ${cfg.textClass}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${cfg.dotClass}`}
                        />
                        <span>اولویت: {cfg.label}</span>
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {toFaDigits(c)} پرونده ({toFaDigits(p)}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${cfg.barClass}`}
                        style={{ width: `${p}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Corrective Action Plan Metrics Grid */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
              آمار تکمیل برنامه اقدام اصلاحی و پیگیری:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2">
                <div className="text-[11px] text-slate-500">اقدام اصلاحی</div>
                <div className="text-sm font-bold text-teal-700 dark:text-teal-300 tabular-nums mt-0.5">
                  {toFaDigits(withCorrectiveActionCnt)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2">
                <div className="text-[11px] text-slate-500">مسئول اجرا</div>
                <div className="text-sm font-bold text-blue-700 dark:text-blue-300 tabular-nums mt-0.5">
                  {toFaDigits(withExecutorCnt)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2">
                <div className="text-[11px] text-slate-500">مهلت اجرا</div>
                <div className="text-sm font-bold text-amber-700 dark:text-amber-300 tabular-nums mt-0.5">
                  {toFaDigits(withDeadlineCnt)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2">
                <div className="text-[11px] text-slate-500">مسئول پیگیری</div>
                <div className="text-sm font-bold text-purple-700 dark:text-purple-300 tabular-nums mt-0.5">
                  {toFaDigits(withFollowUpRespCnt)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-slate-500">نتیجه نهایی</div>
                <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                  {toFaDigits(withFinalResultCnt)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1.75: Detailed Corrective Action Items Analytics */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              تحلیل تخصصی آیتم‌های اقدام اصلاحی
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تفکیک نوع مهلت اجرا، مسئولین اجرا و مسئولین پیگیری در بازه انتخاب‌شده
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onExportCorrectiveActionsExcel(filteredRecords, periodLabel)
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3 py-2 text-xs font-bold transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>خروجی اکسل این بخش</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Deadline Types */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              وضعیت و نوع مهلت اجرا
            </div>
            {[
              {
                label: 'مهلت تک‌تاریخ',
                count: deadlineSingleCnt,
                barClass: 'bg-teal-600 dark:bg-teal-400',
              },
              {
                label: 'مهلت بازه زمانی',
                count: deadlineRangeCnt,
                barClass: 'bg-blue-600 dark:bg-blue-400',
              },
              {
                label: 'بدون مهلت اجرا',
                count: total - withDeadlineCnt,
                barClass: 'bg-slate-400 dark:bg-slate-500',
              },
            ].map((row) => {
              const p = total > 0 ? Math.round((row.count / total) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    <span>{row.label}</span>
                    <span>
                      {toFaDigits(row.count)} ({toFaDigits(p)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200/70 dark:bg-slate-700/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${row.barClass}`}
                      style={{ width: `${p}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Executors */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span>تفکیک مسئول اجرا</span>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {toFaDigits(topExecutors.length)} واحد/نفر
              </span>
            </div>
            {topExecutors.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-3">
                هنوز مسئول اجرایی در این بازه ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pl-1">
                {topExecutors.slice(0, 10).map(([name, cnt]) => {
                  const p = total > 0 ? Math.round((cnt / total) * 100) : 0;
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums gap-2">
                        <span className="truncate">{name}</span>
                        <span className="shrink-0">
                          {toFaDigits(cnt)} ({toFaDigits(p)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-700/70 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                          style={{ width: `${p}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Follow-up Responsibles */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span>تفکیک مسئول پیگیری اقدام</span>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {toFaDigits(topFollowUps.length)} واحد/نفر
              </span>
            </div>
            {topFollowUps.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-3">
                هنوز مسئول پیگیری در این بازه ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pl-1">
                {topFollowUps.slice(0, 10).map(([name, cnt]) => {
                  const p = total > 0 ? Math.round((cnt / total) * 100) : 0;
                  return (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums gap-2">
                        <span className="truncate">{name}</span>
                        <span className="shrink-0">
                          {toFaDigits(cnt)} ({toFaDigits(p)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-700/70 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-purple-600 dark:bg-purple-400"
                          style={{ width: `${p}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Process Issues Breakdown */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          فراوانی مشکلات فرآیندی (۸ محور)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
          تحلیل شکایات فرآیندی شامل مشکلات رفاهی، تغذیه‌ای، پذیرش، دارو و تجهیزات
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
          {PROCESS_ISSUES.map((proc, idx) => {
            const c = pCounts[proc] || 0;
            const p = total > 0 ? Math.round((c / total) * 100) : 0;
            const wBar = Math.round((c / maxP) * 100);
            const barColor = PROCESS_COLORS[idx % PROCESS_COLORS.length];
            return (
              <div key={proc} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  <span>{proc}</span>
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">
                    {toFaDigits(c)} مورد ({toFaDigits(p)}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${wBar}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 3: 14 Hospital Wards & 10 Staff Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            توزیع گزارش‌ها به تفکیک ۱۴ بخش بیمارستان
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            بخش‌های دارای بیشترین فراوانی با رنگ هشدار متمایز شده‌اند
          </p>
          <div className="space-y-2.5">
            {WARDS.map((w) => {
              const c = wCounts[w] || 0;
              const p = total > 0 ? Math.round((c / total) * 100) : 0;
              const wBar = Math.round((c / maxW) * 100);
              const isHigh = c > 0 && c === maxW && maxW >= 2;
              const isMed = !isHigh && c > 0 && wBar >= 50;
              return (
                <div key={w} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    <span>{w}</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {toFaDigits(c)} مورد ({toFaDigits(p)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isHigh
                          ? 'bg-rose-500'
                          : isMed
                          ? 'bg-amber-500'
                          : 'bg-teal-600 dark:bg-teal-400'
                      }`}
                      style={{ width: `${wBar}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            فراوانی گزارش‌ها به تفکیک ۱۰ رده شغلی
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            شامل داروخانه، تأسیسات، کادر درمان و پرسنل اداری و خدماتی
          </p>
          <div className="space-y-2.5">
            {ROLES.map((r) => {
              const c = rCounts[r] || 0;
              const p = total > 0 ? Math.round((c / total) * 100) : 0;
              const wBar = Math.round((c / maxR) * 100);
              return (
                <div key={r} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    <span>{r}</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {toFaDigits(c)} پرونده ({toFaDigits(p)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all"
                      style={{ width: `${wBar}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

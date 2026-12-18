import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import {
  ComplaintRecord,
  formatActionDeadline,
  getDeadlineKind,
  getRecordCorrectiveActionText,
  hasNonEmptyValue,
  normalizeSeverity,
  normalizeStatus,
  PROCESS_ISSUES,
  ROLES,
  SEVERITY_CONFIG,
  STATUS_CONFIG,
  SUBMISSION_METHODS,
  WARDS,
} from '../types';
import {
  extractShiftFromIncident,
  getPersianNowParts,
  toFaDigits,
} from '../utils/jalali';
import { loadTintedLogoPngBase64 } from '../components/HospitalLogo';

function mapRecordToExportRow(item: ComplaintRecord, index: number) {
  const statusLabel =
    STATUS_CONFIG[normalizeStatus(item.status)]?.label || 'در انتظار بررسی';
  const normSev = normalizeSeverity(item.severity);
  const severityLabel = SEVERITY_CONFIG[normSev]?.label || 'بدون اولویت';
  const rolesStr =
    item.staffRoles && item.staffRoles.length > 0
      ? item.staffRoles.join(' | ')
      : '—';
  const processStr =
    item.processIssues && item.processIssues.length > 0
      ? item.processIssues.join(' | ')
      : '—';
  const correctiveActionText =
    item.correctiveAction && item.correctiveAction !== '—'
      ? item.correctiveAction
      : item.followUpNote || '—';

  return {
    ردیف: index + 1,
    'سریال گزارش': item.serial,
    'وضعیت پرونده': statusLabel,
    'شدت / اولویت خطا': severityLabel,
    'روش ثبت اولیه شکایت': item.submissionMethod || '—',
    'نام بخش': item.ward,
    'نام بیمار': item.patientName,
    'تاریخ مراجعه': item.visitDate || '—',
    'زمان ثبت': item.registerDateTime || '—',
    'زمان اتفاق': item.incidentDateTime || '—',
    'علت مراجعه': item.visitReason || '—',
    'رده شغلی مرتبط': rolesStr,
    'مشکلات فرآیندی': processStr,
    'توضیحات سایر موارد فرآیندی': item.processOtherText || '—',
    'شرح مساله': item.issueDescription || '—',
    پیشنهاد: item.suggestion || '—',
    'اقدام اصلاحی': correctiveActionText,
    'مسئول اجرا': item.actionExecutor || '—',
    'مهلت اجرا': formatActionDeadline({
      deadlineType: item.deadlineType || 'single',
      deadlineSingleDate: item.deadlineSingleDate || '—',
      deadlineStartDate: item.deadlineStartDate || '—',
      deadlineEndDate: item.deadlineEndDate || '—',
    }),
    'مسئول پیگیری اقدام': item.followUpResponsible || '—',
    'نتیجه نهایی': item.finalResult || '—',
    'نام تکمیل‌کننده': item.formFillerName || '—',
    'سمت / واحد ثبت‌کننده': item.fillerRole || '—',
    تلفن: item.phone || '—',
  };
}

function downloadWorkbookBuffer(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function populateBrandedWorksheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  title: string,
  subtitle: string,
  rows: Record<string, unknown>[],
  logoImageId: number | null
) {
  const ws = wb.addWorksheet(sheetName, {
    views: [{ rightToLeft: true }],
  });

  if (rows.length === 0) return ws;

  const headers = Object.keys(rows[0]);
  const colCount = headers.length;
  const titleMergeEnd = Math.max(4, Math.min(colCount, 8));

  // Header Banner Rows (Rows 1-3) for Logo + Title
  ws.getRow(1).height = 24;
  ws.getRow(2).height = 22;
  ws.getRow(3).height = 18;

  if (logoImageId !== null) {
    ws.addImage(logoImageId, {
      tl: { col: 0.15, row: 0.15 },
      ext: { width: 50, height: 58 },
    });
  }

  ws.mergeCells(1, 2, 1, titleMergeEnd);
  const titleCell = ws.getCell(1, 2);
  titleCell.value = title;
  titleCell.font = {
    name: 'Tahoma',
    size: 13,
    bold: true,
    color: { argb: 'FF0F766E' },
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'right' };

  ws.mergeCells(2, 2, 2, titleMergeEnd);
  const subCell = ws.getCell(2, 2);
  subCell.value = subtitle;
  subCell.font = {
    name: 'Tahoma',
    size: 10,
    color: { argb: 'FF475569' },
  };
  subCell.alignment = { vertical: 'middle', horizontal: 'right' };

  ws.mergeCells(3, 2, 3, titleMergeEnd);
  const dateCell = ws.getCell(3, 2);
  dateCell.value = `تاریخ تهیه خروجی: ${getPersianNowParts().fullText}`;
  dateCell.font = {
    name: 'Tahoma',
    size: 9,
    color: { argb: 'FF64748B' },
  };
  dateCell.alignment = { vertical: 'middle', horizontal: 'right' };

  // Row 4 blank separator
  ws.getRow(4).height = 8;

  // Row 5: Styled Table Header
  const headerRow = ws.getRow(5);
  headerRow.height = 26;
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    cell.font = {
      name: 'Tahoma',
      size: 10,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F766E' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF0D5C56' } },
      bottom: { style: 'thin', color: { argb: 'FF0D5C56' } },
      left: { style: 'thin', color: { argb: 'FF0D5C56' } },
      right: { style: 'thin', color: { argb: 'FF0D5C56' } },
    };
  });

  // Data Rows starting at Row 6
  rows.forEach((rowObj, rIdx) => {
    const dataRow = ws.getRow(6 + rIdx);
    const isAlt = rIdx % 2 === 1;
    headers.forEach((h, cIdx) => {
      const cell = dataRow.getCell(cIdx + 1);
      cell.value = (rowObj[h] ?? '—') as ExcelJS.CellValue;
      cell.font = {
        name: 'Tahoma',
        size: 9.5,
        color: { argb: 'FF0F172A' },
      };
      if (isAlt) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' },
        };
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: cIdx === 0 ? 'center' : 'right',
        wrapText: true,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  });

  // Auto-size columns reasonably
  headers.forEach((h, idx) => {
    let maxLen = h.length + 4;
    rows.slice(0, 60).forEach((r) => {
      const v = String(r[h] ?? '');
      const lineLen = Math.max(...v.split('\n').map((s) => s.length));
      if (lineLen > maxLen) maxLen = lineLen;
    });
    ws.getColumn(idx + 1).width = Math.min(44, Math.max(12, maxLen + 2));
  });

  return ws;
}

export async function exportRecordsToXLSX(
  records: ComplaintRecord[]
): Promise<boolean> {
  if (records.length === 0) return false;
  const rows = records.map((item, idx) => mapRecordToExportRow(item, idx));

  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'سامانه ثبت و پیگیری شکایات بیمارستان';
    wb.created = new Date();

    const logoBase64 = await loadTintedLogoPngBase64('#0f766e');
    const logoId = logoBase64
      ? wb.addImage({ base64: logoBase64, extension: 'png' })
      : null;

    populateBrandedWorksheet(
      wb,
      'شکایات و خطاها',
      'گزارش رسمی شکایات و خطاهای بیمارستانی',
      `واحد بهبود کیفیت، ایمنی بیمار و رسیدگی به شکایات · مجموع ${toFaDigits(
        records.length
      )} پرونده`,
      rows,
      logoId
    );

    const buffer = await wb.xlsx.writeBuffer();
    downloadWorkbookBuffer(
      buffer as ArrayBuffer,
      `گزارش_شکایات_بیمارستان_${Date.now()}.xlsx`
    );
    return true;
  } catch {
    // Fallback to plain XLSX if ExcelJS encounters an environment limitation
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'شکایات و خطاها');
    XLSX.writeFile(wb, `گزارش_شکایات_بیمارستان_${Date.now()}.xlsx`);
    return true;
  }
}

export function exportRecordsToCSV(records: ComplaintRecord[]): boolean {
  if (records.length === 0) return false;
  const rows = records.map((item, idx) => mapRecordToExportRow(item, idx));
  const headers = Object.keys(rows[0]);

  const lines = [headers.join(',')];
  rows.forEach((rowObj) => {
    const values = headers.map((h) => {
      const val = (rowObj as Record<string, unknown>)[h] ?? '';
      return `"${String(val).replace(/"/g, '""')}"`;
    });
    lines.push(values.join(','));
  });

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `شکایات_بیمارستان_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

export async function exportMultiSheetStatsXLSX(
  records: ComplaintRecord[],
  periodLabel = 'همه زمان‌ها'
): Promise<boolean> {
  if (records.length === 0) return false;
  const total = records.length;

  // شیت ۱: آمار بخش‌ها
  const wardRows = WARDS.map((w) => {
    const c = records.filter((x) => x.ward === w).length;
    return {
      'بازه زمانی گزارش': periodLabel,
      'نام بخش': w,
      'تعداد گزارش‌ها': c,
      'سهم از کل پرونده‌ها': `${Math.round((c / total) * 100)}%`,
    };
  });

  // شیت ۲: آمار رده‌های شغلی (۱۰ رده)
  const roleRows = ROLES.map((r) => {
    const c = records.filter((x) => (x.staffRoles || []).includes(r)).length;
    return {
      'بازه زمانی گزارش': periodLabel,
      'رده شغلی': r,
      'تعداد موارد ثبت‌شده': c,
      'درصد نسبت به کل پرونده‌ها': `${Math.round((c / total) * 100)}%`,
    };
  });

  // شیت ۳: آمار مشکلات فرآیندی
  const processRows = PROCESS_ISSUES.map((p) => {
    const c = records.filter((x) => (x.processIssues || []).includes(p)).length;
    return {
      'بازه زمانی گزارش': periodLabel,
      'موضوع فرآیندی': p,
      'تعداد موارد ثبت‌شده': c,
      'درصد نسبت به کل پرونده‌ها': `${Math.round((c / total) * 100)}%`,
    };
  });

  // شیت ۴: آمار شیفت‌های کاری، روش ثبت، اولویت خطا و وضعیت پرونده
  let morning = 0,
    evening = 0,
    night = 0,
    unspecified = 0;
  records.forEach((r) => {
    const s = extractShiftFromIncident(r.incidentDateTime);
    if (s === 'morning') morning++;
    else if (s === 'evening') evening++;
    else if (s === 'night') night++;
    else unspecified++;
  });

  const shiftAndStatusRows = [
    {
      دسته‌بندی: 'شیفت صبح (۰۷:۰۰ تا ۱۳:۳۰)',
      تعداد: morning,
      درصد: `${Math.round((morning / total) * 100)}%`,
    },
    {
      دسته‌بندی: 'شیفت عصر (۱۳:۳۰ تا ۱۹:۳۰)',
      تعداد: evening,
      درصد: `${Math.round((evening / total) * 100)}%`,
    },
    {
      دسته‌بندی: 'شیفت شب (۱۹:۳۰ تا ۰۷:۰۰)',
      تعداد: night,
      درصد: `${Math.round((night / total) * 100)}%`,
    },
    {
      دسته‌بندی: 'فاقد ساعت وقوع ثبت‌شده',
      تعداد: unspecified,
      درصد: `${Math.round((unspecified / total) * 100)}%`,
    },
    ...SUBMISSION_METHODS.map((method) => {
      const cnt = records.filter((r) => r.submissionMethod === method).length;
      return {
        دسته‌بندی: `روش ثبت اولیه: ${method}`,
        تعداد: cnt,
        درصد: `${Math.round((cnt / total) * 100)}%`,
      };
    }),
    ...Object.entries(SEVERITY_CONFIG).map(([key, meta]) => {
      const cnt = records.filter(
        (r) => normalizeSeverity(r.severity) === key
      ).length;
      return {
        دسته‌بندی: `سطح اولویت: ${meta.label}`,
        تعداد: cnt,
        درصد: `${Math.round((cnt / total) * 100)}%`,
      };
    }),
    ...Object.entries(STATUS_CONFIG).map(([key, meta]) => {
      const cnt = records.filter((r) => normalizeStatus(r.status) === key).length;
      return {
        دسته‌بندی: `وضعیت پرونده: ${meta.label}`,
        تعداد: cnt,
        درصد: `${Math.round((cnt / total) * 100)}%`,
      };
    }),
  ];

  // شیت ۵: آمار و تفکیک کامل آیتم‌های اقدام اصلاحی
  const countByField = (
    extractor: (r: ComplaintRecord) => string
  ): { name: string; count: number }[] => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      const val = extractor(r).trim();
      const key = hasNonEmptyValue(val) ? val : 'ثبت‌نشده / نامشخص';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        if (a.name === 'ثبت‌نشده / نامشخص') return 1;
        if (b.name === 'ثبت‌نشده / نامشخص') return -1;
        return b.count - a.count;
      });
  };

  const withActionCnt = records.filter((r) =>
    Boolean(getRecordCorrectiveActionText(r))
  ).length;
  const withExecutorCnt = records.filter((r) =>
    hasNonEmptyValue(r.actionExecutor)
  ).length;
  const singleDeadlineCnt = records.filter(
    (r) => getDeadlineKind(r) === 'single'
  ).length;
  const rangeDeadlineCnt = records.filter(
    (r) => getDeadlineKind(r) === 'range'
  ).length;
  const withDeadlineCnt = singleDeadlineCnt + rangeDeadlineCnt;
  const withFollowUpRespCnt = records.filter((r) =>
    hasNonEmptyValue(r.followUpResponsible)
  ).length;
  const withFinalResultCnt = records.filter((r) =>
    hasNonEmptyValue(r.finalResult)
  ).length;

  const pctStr = (cnt: number) => `${Math.round((cnt / total) * 100)}%`;

  const correctiveStatsRows: Record<string, unknown>[] = [
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'دارای اقدام اصلاحی تعریف‌شده',
      تعداد: withActionCnt,
      'درصد از کل پرونده‌ها': pctStr(withActionCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'فاقد اقدام اصلاحی',
      تعداد: total - withActionCnt,
      'درصد از کل پرونده‌ها': pctStr(total - withActionCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'دارای مسئول اجرا',
      تعداد: withExecutorCnt,
      'درصد از کل پرونده‌ها': pctStr(withExecutorCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'فاقد مسئول اجرا',
      تعداد: total - withExecutorCnt,
      'درصد از کل پرونده‌ها': pctStr(total - withExecutorCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'دارای مهلت اجرا (تک‌تاریخ یا بازه)',
      تعداد: withDeadlineCnt,
      'درصد از کل پرونده‌ها': pctStr(withDeadlineCnt),
    },
    {
      محور: 'نوع مهلت اجرا',
      'آیتم / عنوان': 'مهلت تک‌تاریخ',
      تعداد: singleDeadlineCnt,
      'درصد از کل پرونده‌ها': pctStr(singleDeadlineCnt),
    },
    {
      محور: 'نوع مهلت اجرا',
      'آیتم / عنوان': 'مهلت بازه زمانی',
      تعداد: rangeDeadlineCnt,
      'درصد از کل پرونده‌ها': pctStr(rangeDeadlineCnt),
    },
    {
      محور: 'نوع مهلت اجرا',
      'آیتم / عنوان': 'بدون مهلت اجرا',
      تعداد: total - withDeadlineCnt,
      'درصد از کل پرونده‌ها': pctStr(total - withDeadlineCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'دارای مسئول پیگیری اقدام',
      تعداد: withFollowUpRespCnt,
      'درصد از کل پرونده‌ها': pctStr(withFollowUpRespCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'فاقد مسئول پیگیری اقدام',
      تعداد: total - withFollowUpRespCnt,
      'درصد از کل پرونده‌ها': pctStr(total - withFollowUpRespCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'دارای نتیجه نهایی ثبت‌شده',
      تعداد: withFinalResultCnt,
      'درصد از کل پرونده‌ها': pctStr(withFinalResultCnt),
    },
    {
      محور: 'شاخص تکمیل',
      'آیتم / عنوان': 'فاقد نتیجه نهایی',
      تعداد: total - withFinalResultCnt,
      'درصد از کل پرونده‌ها': pctStr(total - withFinalResultCnt),
    },
    ...countByField((r) => r.actionExecutor || '').map((item) => ({
      محور: 'تفکیک مسئول اجرا',
      'آیتم / عنوان': item.name,
      تعداد: item.count,
      'درصد از کل پرونده‌ها': pctStr(item.count),
    })),
    ...countByField((r) => r.followUpResponsible || '').map((item) => ({
      محور: 'تفکیک مسئول پیگیری اقدام',
      'آیتم / عنوان': item.name,
      تعداد: item.count,
      'درصد از کل پرونده‌ها': pctStr(item.count),
    })),
  ];

  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'سامانه ثبت و پیگیری شکایات بیمارستان';
    wb.created = new Date();

    const logoBase64 = await loadTintedLogoPngBase64('#0f766e');
    const logoId = logoBase64
      ? wb.addImage({ base64: logoBase64, extension: 'png' })
      : null;

    const sub = `بازه زمانی: ${periodLabel} · مجموع ${toFaDigits(total)} پرونده`;

    populateBrandedWorksheet(
      wb,
      'آمار بخش‌ها',
      'گزارش آماری شکایات و خطاها به تفکیک بخش‌های بیمارستان',
      sub,
      wardRows,
      logoId
    );
    populateBrandedWorksheet(
      wb,
      'آمار رده شغلی',
      'گزارش آماری شکایات و خطاها به تفکیک رده‌های شغلی',
      sub,
      roleRows,
      logoId
    );
    populateBrandedWorksheet(
      wb,
      'آمار مشکلات فرآیندی',
      'گزارش آماری مشکلات فرآیندی بیمارستان',
      sub,
      processRows,
      logoId
    );
    populateBrandedWorksheet(
      wb,
      'شیفت، روش ثبت و اولویت',
      'تحلیل شیفت وقوع، روش ثبت اولیه، اولویت خطا و وضعیت پرونده',
      sub,
      shiftAndStatusRows,
      logoId
    );
    populateBrandedWorksheet(
      wb,
      'آمار اقدام اصلاحی',
      'تحلیل و تفکیک کامل آیتم‌های برنامه اقدام اصلاحی',
      sub,
      correctiveStatsRows,
      logoId
    );

    const buffer = await wb.xlsx.writeBuffer();
    downloadWorkbookBuffer(
      buffer as ArrayBuffer,
      `آمار_جامع_شکایات_بیمارستان_${Date.now()}.xlsx`
    );
    return true;
  } catch {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(wardRows),
      'آمار بخش‌ها'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(roleRows),
      'آمار رده شغلی'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(processRows),
      'آمار مشکلات فرآیندی'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(shiftAndStatusRows),
      'شیفت، روش ثبت و اولویت'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(correctiveStatsRows),
      'آمار اقدام اصلاحی'
    );
    XLSX.writeFile(wb, `آمار_جامع_شکایات_بیمارستان_${Date.now()}.xlsx`);
    return true;
  }
}

export async function exportCorrectiveActionsXLSX(
  records: ComplaintRecord[],
  periodLabel = 'فهرست انتخاب‌شده'
): Promise<boolean> {
  if (records.length === 0) return false;
  const total = records.length;

  const detailRows = records.map((item, idx) => {
    const statusLabel =
      STATUS_CONFIG[normalizeStatus(item.status)]?.label || 'در انتظار بررسی';
    const severityLabel =
      SEVERITY_CONFIG[normalizeSeverity(item.severity)]?.label || 'بدون اولویت';
    const dlKind = getDeadlineKind(item);
    const dlKindLabel =
      dlKind === 'single'
        ? 'تک‌تاریخ'
        : dlKind === 'range'
        ? 'بازه زمانی'
        : 'بدون مهلت';
    const actionText = getRecordCorrectiveActionText(item) || '—';

    return {
      ردیف: idx + 1,
      'سریال گزارش': item.serial,
      'تاریخ ثبت': item.registerDateTime || '—',
      'نام بخش': item.ward || '—',
      'نام بیمار': item.patientName || '—',
      'وضعیت رسیدگی': statusLabel,
      'سطح اولویت': severityLabel,
      'اقدام اصلاحی': actionText,
      'مسئول اجرا': hasNonEmptyValue(item.actionExecutor)
        ? item.actionExecutor
        : '—',
      'نوع مهلت اجرا': dlKindLabel,
      'مهلت اجرا': formatActionDeadline({
        deadlineType: item.deadlineType || 'single',
        deadlineSingleDate: item.deadlineSingleDate || '—',
        deadlineStartDate: item.deadlineStartDate || '—',
        deadlineEndDate: item.deadlineEndDate || '—',
      }),
      'مسئول پیگیری اقدام': hasNonEmptyValue(item.followUpResponsible)
        ? item.followUpResponsible
        : '—',
      'نتیجه نهایی': hasNonEmptyValue(item.finalResult)
        ? item.finalResult
        : '—',
    };
  });

  const buildBreakdown = (extractor: (r: ComplaintRecord) => string) => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      const val = extractor(r).trim();
      const key = hasNonEmptyValue(val) ? val : 'ثبت‌نشده / نامشخص';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        if (a.name === 'ثبت‌نشده / نامشخص') return 1;
        if (b.name === 'ثبت‌نشده / نامشخص') return -1;
        return b.count - a.count;
      });
  };

  const pctStr = (cnt: number) => `${Math.round((cnt / total) * 100)}%`;
  const withActionCnt = records.filter((r) =>
    Boolean(getRecordCorrectiveActionText(r))
  ).length;
  const withExecutorCnt = records.filter((r) =>
    hasNonEmptyValue(r.actionExecutor)
  ).length;
  const singleDeadlineCnt = records.filter(
    (r) => getDeadlineKind(r) === 'single'
  ).length;
  const rangeDeadlineCnt = records.filter(
    (r) => getDeadlineKind(r) === 'range'
  ).length;
  const withFollowUpRespCnt = records.filter((r) =>
    hasNonEmptyValue(r.followUpResponsible)
  ).length;
  const withFinalResultCnt = records.filter((r) =>
    hasNonEmptyValue(r.finalResult)
  ).length;

  const summaryRows: Record<string, unknown>[] = [
    {
      محور: 'شاخص کلی',
      عنوان: 'دارای اقدام اصلاحی',
      تعداد: withActionCnt,
      درصد: pctStr(withActionCnt),
    },
    {
      محور: 'شاخص کلی',
      عنوان: 'دارای مسئول اجرا',
      تعداد: withExecutorCnt,
      درصد: pctStr(withExecutorCnt),
    },
    {
      محور: 'شاخص کلی',
      عنوان: 'دارای مهلت اجرا (تک‌تاریخ)',
      تعداد: singleDeadlineCnt,
      درصد: pctStr(singleDeadlineCnt),
    },
    {
      محور: 'شاخص کلی',
      عنوان: 'دارای مهلت اجرا (بازه زمانی)',
      تعداد: rangeDeadlineCnt,
      درصد: pctStr(rangeDeadlineCnt),
    },
    {
      محور: 'شاخص کلی',
      عنوان: 'فاقد مهلت اجرا',
      تعداد: total - singleDeadlineCnt - rangeDeadlineCnt,
      درصد: pctStr(total - singleDeadlineCnt - rangeDeadlineCnt),
    },
    {
      محور: 'شاخص کلی',
      عنوان: 'دارای مسئول پیگیری اقدام',
      تعداد: withFollowUpRespCnt,
      درصد: pctStr(withFollowUpRespCnt),
    },
    {
      محور: 'شاخص کلی',
      عنوان: 'دارای نتیجه نهایی',
      تعداد: withFinalResultCnt,
      درصد: pctStr(withFinalResultCnt),
    },
    ...buildBreakdown((r) => r.actionExecutor || '').map((item) => ({
      محور: 'مسئول اجرا',
      عنوان: item.name,
      تعداد: item.count,
      درصد: pctStr(item.count),
    })),
    ...buildBreakdown((r) => r.followUpResponsible || '').map((item) => ({
      محور: 'مسئول پیگیری اقدام',
      عنوان: item.name,
      تعداد: item.count,
      درصد: pctStr(item.count),
    })),
  ];

  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'سامانه ثبت و پیگیری شکایات بیمارستان';
    wb.created = new Date();

    const logoBase64 = await loadTintedLogoPngBase64('#0f766e');
    const logoId = logoBase64
      ? wb.addImage({ base64: logoBase64, extension: 'png' })
      : null;

    const sub = `${periodLabel} · مجموع ${toFaDigits(total)} پرونده`;

    populateBrandedWorksheet(
      wb,
      'جزئیات اقدام اصلاحی',
      'گزارش تخصصی برنامه اقدام اصلاحی و پیگیری پرونده‌ها',
      sub,
      detailRows,
      logoId
    );
    populateBrandedWorksheet(
      wb,
      'خلاصه آماری اقدام اصلاحی',
      'خلاصه شاخص‌ها، نوع مهلت، مجریان و مسئولین پیگیری',
      sub,
      summaryRows,
      logoId
    );

    const buffer = await wb.xlsx.writeBuffer();
    downloadWorkbookBuffer(
      buffer as ArrayBuffer,
      `گزارش_اقدامات_اصلاحی_${Date.now()}.xlsx`
    );
    return true;
  } catch {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(detailRows),
      'جزئیات اقدام اصلاحی'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(summaryRows),
      'خلاصه آماری اقدام اصلاحی'
    );
    XLSX.writeFile(wb, `گزارش_اقدامات_اصلاحی_${Date.now()}.xlsx`);
    return true;
  }
}

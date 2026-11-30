import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import {
  ComplaintRecord,
  formatActionDeadline,
  normalizeSeverity,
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
    STATUS_CONFIG[item.status || 'pending']?.label || 'در انتظار بررسی';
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
      const cnt = records.filter((r) => (r.status || 'pending') === key).length;
      return {
        دسته‌بندی: `وضعیت پرونده: ${meta.label}`,
        تعداد: cnt,
        درصد: `${Math.round((cnt / total) * 100)}%`,
      };
    }),
    {
      دسته‌بندی: 'برنامه اصلاحی: دارای اقدام اصلاحی تعریف‌شده',
      تعداد: records.filter(
        (r) =>
          (r.correctiveAction && r.correctiveAction !== '—') ||
          (r.followUpNote && r.followUpNote !== '—')
      ).length,
      درصد: `${Math.round(
        (records.filter(
          (r) =>
            (r.correctiveAction && r.correctiveAction !== '—') ||
            (r.followUpNote && r.followUpNote !== '—')
        ).length /
          total) *
          100
      )}%`,
    },
    {
      دسته‌بندی: 'برنامه اصلاحی: دارای مسئول اجرا',
      تعداد: records.filter(
        (r) => r.actionExecutor && r.actionExecutor !== '—'
      ).length,
      درصد: `${Math.round(
        (records.filter((r) => r.actionExecutor && r.actionExecutor !== '—')
          .length /
          total) *
          100
      )}%`,
    },
    {
      دسته‌بندی: 'برنامه اصلاحی: دارای مهلت اجرا (تک‌تاریخ یا بازه)',
      تعداد: records.filter((r) => {
        const dl = formatActionDeadline({
          deadlineType: r.deadlineType || 'single',
          deadlineSingleDate: r.deadlineSingleDate || '—',
          deadlineStartDate: r.deadlineStartDate || '—',
          deadlineEndDate: r.deadlineEndDate || '—',
        });
        return dl && dl !== '—';
      }).length,
      درصد: `${Math.round(
        (records.filter((r) => {
          const dl = formatActionDeadline({
            deadlineType: r.deadlineType || 'single',
            deadlineSingleDate: r.deadlineSingleDate || '—',
            deadlineStartDate: r.deadlineStartDate || '—',
            deadlineEndDate: r.deadlineEndDate || '—',
          });
          return dl && dl !== '—';
        }).length /
          total) *
          100
      )}%`,
    },
    {
      دسته‌بندی: 'برنامه اصلاحی: دارای مسئول پیگیری',
      تعداد: records.filter(
        (r) => r.followUpResponsible && r.followUpResponsible !== '—'
      ).length,
      درصد: `${Math.round(
        (records.filter(
          (r) => r.followUpResponsible && r.followUpResponsible !== '—'
        ).length /
          total) *
          100
      )}%`,
    },
    {
      دسته‌بندی: 'برنامه اصلاحی: دارای نتیجه نهایی ثبت‌شده',
      تعداد: records.filter((r) => r.finalResult && r.finalResult !== '—')
        .length,
      درصد: `${Math.round(
        (records.filter((r) => r.finalResult && r.finalResult !== '—').length /
          total) *
          100
      )}%`,
    },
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
      'شیفت، اولویت و اقدام اصلاحی',
      'تحلیل شیفت وقوع، روش ثبت، اولویت خطا و برنامه اقدام اصلاحی',
      sub,
      shiftAndStatusRows,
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
      'شیفت، اولویت و اقدام اصلاحی'
    );
    XLSX.writeFile(wb, `آمار_جامع_شکایات_بیمارستان_${Date.now()}.xlsx`);
    return true;
  }
}

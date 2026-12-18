import React from 'react';
import { Copy, Edit3, Printer, X } from 'lucide-react';
import {
  ComplaintRecord,
  formatActionDeadline,
  normalizeSeverity,
  normalizeStatus,
  SEVERITY_CONFIG,
  STATUS_CONFIG,
} from '../types';
import { HospitalLogo } from './HospitalLogo';

interface RecordDetailModalProps {
  record: ComplaintRecord | null;
  onClose: () => void;
  onEdit: (record: ComplaintRecord) => void;
  onCopyText: (text: string, msg: string) => void;
}

export const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  record,
  onClose,
  onEdit,
  onCopyText,
}) => {
  if (!record) return null;

  const normalizedRecSeverity = normalizeSeverity(record.severity);
  const statusMeta = STATUS_CONFIG[normalizeStatus(record.status)];
  const severityMeta = SEVERITY_CONFIG[normalizedRecSeverity];
  const formattedSavedDeadline = formatActionDeadline({
    deadlineType: record.deadlineType || 'single',
    deadlineSingleDate: record.deadlineSingleDate || '—',
    deadlineStartDate: record.deadlineStartDate || '—',
    deadlineEndDate: record.deadlineEndDate || '—',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    const summary = [
      `سریال گزارش: ${record.serial}`,
      `وضعیت پرونده: ${statusMeta.label}`,
      `سطح اولویت: ${severityMeta.label}`,
      `روش ثبت اولیه: ${record.submissionMethod || '—'}`,
      `بخش: ${record.ward}`,
      `نام بیمار: ${record.patientName}`,
      `تکمیل‌کننده: ${record.formFillerName}${
        record.fillerRole && record.fillerRole !== '—'
          ? ` (${record.fillerRole})`
          : ''
      }`,
      `زمان ثبت: ${record.registerDateTime}`,
      `زمان وقوع: ${record.incidentDateTime}`,
      `رده‌های شغلی: ${(record.staffRoles || []).join('، ') || '—'}`,
      `مشکلات فرآیندی: ${(record.processIssues || []).join('، ') || '—'}${
        record.processOtherText && record.processOtherText !== '—'
          ? ` (${record.processOtherText})`
          : ''
      }`,
      `شرح مساله: ${record.issueDescription}`,
      `پیشنهاد: ${record.suggestion}`,
      `اقدام اصلاحی: ${record.correctiveAction || record.followUpNote || '—'}`,
      `مسئول اجرا: ${record.actionExecutor || '—'}`,
      `مهلت اجرا: ${formattedSavedDeadline}`,
      `مسئول پیگیری: ${record.followUpResponsible || '—'}`,
      `نتیجه نهایی: ${record.finalResult || '—'}`,
    ].join('\n');
    onCopyText(summary, 'خلاصه کامل پرونده کپی شد');
  };

  return (
    <div
      className="screen-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Screen Interactive Modal Card */}
      <div className="screen-modal-card no-print w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-2xl my-auto max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/70 border border-teal-500/30 p-1.5 shrink-0">
              <HospitalLogo variant="app" className="h-full w-full" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-slate-100">
                  پرونده شکایت و گزارش خطا
                </h3>
                <span
                  className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70 tabular-nums"
                  dir="ltr"
                >
                  {record.serial}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>ثبت‌شده در {record.registerDateTime}</span>
                <span>·</span>
                <span>بخش {record.ward}</span>
                <span>·</span>
                <span className={`font-bold ${severityMeta.textClass}`}>
                  اولویت: {severityMeta.label}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              title="چاپ فرم رسمی یا ذخیره PDF"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 px-3 text-xs font-bold text-white dark:text-slate-950 transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>چاپ فرم</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              title="کپی خلاصه پرونده"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">کپی متن</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-rose-500 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Complete Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              نام بخش
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {record.ward}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              روش ثبت اولیه شکایت
            </div>
            <div className="text-xs font-bold text-teal-700 dark:text-teal-300 mt-0.5">
              {record.submissionMethod || '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              نام و نام خانوادگی بیمار
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {record.patientName}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              تکمیل‌کننده فرم
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {record.formFillerName}
              {record.fillerRole && record.fillerRole !== '—'
                ? ` (${record.fillerRole})`
                : ''}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              شماره تماس
            </div>
            <div
              className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums"
              dir="ltr"
            >
              {record.phone || '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              تاریخ مراجعه یا بستری
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
              {record.visitDate || '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              زمان حدودی وقوع اتفاق
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
              {record.incidentDateTime || '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 col-span-2 sm:col-span-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              علت مراجعه یا بستری
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {record.visitReason || '—'}
            </div>
          </div>
        </div>

        {/* Staff Roles & Process Issues */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              رده شغلی مرتبط (در صورت وجود)
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {record.staffRoles && record.staffRoles.length > 0
                ? record.staffRoles.join(' · ')
                : 'بدون انتخاب رده شغلی'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              مشکلات فرآیندی
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {record.processIssues && record.processIssues.length > 0
                ? record.processIssues.join(' · ')
                : 'بدون انتخاب مورد فرآیندی'}
              {record.processOtherText && record.processOtherText !== '—' && (
                <div className="mt-1 text-xs font-normal text-teal-700 dark:text-teal-300">
                  توضیح سایر موارد: {record.processOtherText}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Issue Description & Suggestion */}
        <div className="space-y-2.5 mb-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              شرح کامل مساله / خطا
            </div>
            <div className="text-xs sm:text-sm leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
              {record.issueDescription}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              پیشنهاد و راهکار مراجعه‌کننده / گزارش‌دهنده
            </div>
            <div className="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
              {record.suggestion || '—'}
            </div>
          </div>
        </div>

        {/* Read-only Summary of Section 5 (Severity, Action Plan & Final Result) */}
        <div className="rounded-2xl border border-teal-200/80 dark:border-teal-900/60 bg-teal-50/30 dark:bg-teal-950/20 p-4 mb-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200/60 dark:border-teal-900/50 pb-2.5">
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
              سطح شدت، برنامه اقدام اصلاحی و نتیجه
            </div>
            <div className="flex items-center gap-2.5 text-xs font-bold">
              <span className={`inline-flex items-center gap-1 ${statusMeta.textClass}`}>
                <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
                <span>{statusMeta.label}</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className={`inline-flex items-center gap-1 ${severityMeta.textClass}`}>
                <span className={`h-2 w-2 rounded-full ${severityMeta.dotClass}`} />
                <span>{severityMeta.label}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 p-2.5 border border-slate-200/70 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                مسئول اجرا
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {record.actionExecutor || '—'}
              </div>
            </div>
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 p-2.5 border border-slate-200/70 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                مهلت اجرا
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                {formattedSavedDeadline}
              </div>
            </div>
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 p-2.5 border border-slate-200/70 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                مسئول پیگیری
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {record.followUpResponsible || '—'}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 p-3 border border-slate-200/70 dark:border-slate-800 text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
            <span className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
              اقدام اصلاحی:
            </span>
            {record.correctiveAction && record.correctiveAction !== '—'
              ? record.correctiveAction
              : record.followUpNote && record.followUpNote !== '—'
              ? record.followUpNote
              : '—'}
          </div>

          <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 p-3 border border-slate-200/70 dark:border-slate-800 text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
            <span className="font-bold text-slate-600 dark:text-slate-400 block mb-1">
              نتیجه نهایی:
            </span>
            {record.finalResult && record.finalResult !== '—'
              ? record.finalResult
              : '—'}
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(record)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-xs sm:text-sm py-2.5 px-4 transition-colors cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              <span>ویرایش کامل این گزارش</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 font-bold text-xs sm:text-sm py-2.5 px-4 hover:bg-teal-100 transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>چاپ فرم (PDF)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm py-2.5 px-5 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>

      {/* ========================================================================
          OFFICIAL A4 PRINT / PDF FORM SHEET (Visible only in @media print)
          ======================================================================== */}
      <div className="print-only-sheet" dir="rtl">
        <div
          style={{
            border: '2px solid #0f766e',
            padding: '16px',
            borderRadius: '8px',
          }}
        >
          {/* Official Header with Hospital Logo */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '2px solid #0f766e',
              paddingBottom: '12px',
              marginBottom: '12px',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '54px',
                  height: '60px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid #99f6e4',
                  backgroundColor: '#f0fdfa',
                  borderRadius: '8px',
                  padding: '5px',
                  flexShrink: 0,
                }}
              >
                <HospitalLogo
                  variant="print"
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
              <div>
                <div
                  style={{
                    fontSize: '14pt',
                    fontWeight: 900,
                    color: '#0f172a',
                  }}
                >
                  فرم رسمی ثبت و رسیدگی به شکایات و خطاهای بیمارستانی
                </div>
                <div
                  style={{
                    fontSize: '9.5pt',
                    color: '#0f766e',
                    fontWeight: 700,
                    marginTop: '2px',
                  }}
                >
                  واحد بهبود کیفیت، ایمنی بیمار و رسیدگی به شکایات مراجعین
                </div>
              </div>
            </div>
            <div
              style={{
                textAlign: 'left',
                fontSize: '9pt',
                lineHeight: 1.7,
                flexShrink: 0,
              }}
            >
              <div>
                <strong>شماره سریال: </strong>
                <span
                  style={{
                    fontFamily: 'monospace',
                    fontWeight: 900,
                    color: '#0f766e',
                  }}
                  dir="ltr"
                >
                  {record.serial}
                </span>
              </div>
              <div>
                <strong>وضعیت پرونده: </strong>
                <span>{statusMeta.label}</span>
              </div>
              <div>
                <strong>سطح اولویت: </strong>
                <span>{severityMeta.label}</span>
              </div>
            </div>
          </div>

          {/* Section 1 Table: Patient & Visit Details */}
          <div
            style={{
              fontWeight: 800,
              fontSize: '10pt',
              marginBottom: '5px',
              color: '#0f766e',
            }}
          >
            ۱. مشخصات بیمار، روش ثبت، اطلاعات مراجعه و ثبت‌کننده گزارش
          </div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '12px',
              fontSize: '9pt',
            }}
          >
            <tbody>
              <tr>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '5px 8px',
                    width: '33%',
                  }}
                >
                  <strong>نام بخش: </strong> {record.ward}
                </td>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '5px 8px',
                    width: '33%',
                  }}
                >
                  <strong>روش ثبت اولیه: </strong>{' '}
                  {record.submissionMethod || '—'}
                </td>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '5px 8px',
                    width: '34%',
                  }}
                >
                  <strong>نام بیمار: </strong> {record.patientName}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>
                  <strong>تاریخ مراجعه یا بستری: </strong>{' '}
                  {record.visitDate || '—'}
                </td>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>
                  <strong>زمان ثبت گزارش: </strong> {record.registerDateTime}
                </td>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>
                  <strong>زمان حدودی وقوع اتفاق: </strong>{' '}
                  {record.incidentDateTime || '—'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>
                  <strong>تکمیل‌کننده فرم: </strong> {record.formFillerName}
                  {record.fillerRole && record.fillerRole !== '—'
                    ? ` (${record.fillerRole})`
                    : ''}
                </td>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>
                  <strong>تلفن تماس: </strong>{' '}
                  <span dir="ltr">{record.phone || '—'}</span>
                </td>
                <td style={{ border: '1px solid #475569', padding: '5px 8px' }}>
                  <strong>علت مراجعه: </strong> {record.visitReason || '—'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Section 2: Roles & Process Categories */}
          <div
            style={{
              fontWeight: 800,
              fontSize: '10pt',
              marginBottom: '5px',
              color: '#0f766e',
            }}
          >
            ۲. محورهای شکایت (رده شغلی و مشکلات فرآیندی)
          </div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '12px',
              fontSize: '9pt',
            }}
          >
            <tbody>
              <tr>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '6px 8px',
                    width: '50%',
                  }}
                >
                  <strong>رده شغلی مرتبط: </strong>
                  {record.staffRoles && record.staffRoles.length > 0
                    ? record.staffRoles.join(' ، ')
                    : '—'}
                </td>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '6px 8px',
                    width: '50%',
                  }}
                >
                  <strong>مشکلات فرآیندی: </strong>
                  {record.processIssues && record.processIssues.length > 0
                    ? record.processIssues.join(' ، ')
                    : '—'}
                  {record.processOtherText && record.processOtherText !== '—'
                    ? ` (سایر: ${record.processOtherText})`
                    : ''}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Section 3: Description & Suggestion */}
          <div
            style={{
              fontWeight: 800,
              fontSize: '10pt',
              marginBottom: '5px',
              color: '#0f766e',
            }}
          >
            ۳. شرح کامل مساله / خطا و پیشنهاد بهبود
          </div>
          <div
            style={{
              border: '1px solid #475569',
              padding: '7px 9px',
              minHeight: '72px',
              marginBottom: '8px',
              fontSize: '9pt',
              whiteSpace: 'pre-wrap',
            }}
          >
            <strong>شرح مساله: </strong>
            {record.issueDescription}
          </div>
          <div
            style={{
              border: '1px solid #475569',
              padding: '6px 9px',
              minHeight: '42px',
              marginBottom: '12px',
              fontSize: '9pt',
              whiteSpace: 'pre-wrap',
            }}
          >
            <strong>پیشنهاد مراجعه‌کننده / گزارش‌دهنده: </strong>
            {record.suggestion || '—'}
          </div>

          {/* Section 4: Corrective Action Plan, Executors, Deadlines & Final Result */}
          <div
            style={{
              fontWeight: 800,
              fontSize: '10pt',
              marginBottom: '5px',
              color: '#0f766e',
            }}
          >
            ۴. برنامه اقدام اصلاحی، مسئولین پیگیری، مهلت اجرا و نتیجه نهایی
          </div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '14px',
              fontSize: '9pt',
            }}
          >
            <tbody>
              <tr>
                <td
                  colSpan={3}
                  style={{
                    border: '1px solid #475569',
                    padding: '7px 8px',
                    minHeight: '48px',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  <strong>اقدام اصلاحی مد نظر: </strong>
                  {record.correctiveAction && record.correctiveAction !== '—'
                    ? record.correctiveAction
                    : record.followUpNote && record.followUpNote !== '—'
                    ? record.followUpNote
                    : '—'}
                </td>
              </tr>
              <tr>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '6px 8px',
                    width: '33%',
                  }}
                >
                  <strong>مسئول اجرا: </strong> {record.actionExecutor || '—'}
                </td>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '6px 8px',
                    width: '34%',
                  }}
                >
                  <strong>مهلت اجرا: </strong> {formattedSavedDeadline}
                </td>
                <td
                  style={{
                    border: '1px solid #475569',
                    padding: '6px 8px',
                    width: '33%',
                  }}
                >
                  <strong>مسئول پیگیری: </strong>{' '}
                  {record.followUpResponsible || '—'}
                </td>
              </tr>
              <tr>
                <td
                  colSpan={3}
                  style={{
                    border: '1px solid #475569',
                    padding: '7px 8px',
                    minHeight: '48px',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  <strong>نتیجه نهایی: </strong>
                  {record.finalResult && record.finalResult !== '—'
                    ? record.finalResult
                    : '—'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Official Signature Boxes */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '12px',
              fontSize: '8.5pt',
              textAlign: 'center',
              marginTop: '12px',
            }}
          >
            <div
              style={{
                border: '1px solid #64748b',
                borderRadius: '6px',
                padding: '8px 6px 32px',
              }}
            >
              <strong>نام و امضای مسئول اجرا</strong>
            </div>
            <div
              style={{
                border: '1px solid #64748b',
                borderRadius: '6px',
                padding: '8px 6px 32px',
              }}
            >
              <strong>نام و امضای مسئول پیگیری اقدام</strong>
            </div>
            <div
              style={{
                border: '1px solid #64748b',
                borderRadius: '6px',
                padding: '8px 6px 32px',
              }}
            >
              <strong>امضای مدیریت / کمیته بهبود کیفیت</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

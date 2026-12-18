import React from 'react';
import {
  ComplaintRecord,
  ComplaintSeverity,
  ComplaintStatus,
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
import { HospitalLogo } from './HospitalLogo';

interface ArchivePrintSheetProps {
  records: ComplaintRecord[];
}

export const ArchivePrintSheet: React.FC<ArchivePrintSheetProps> = ({
  records,
}) => {
  const nowStr = getPersianNowParts().fullText;

  return (
    <div className="print-only-sheet" dir="rtl">
      <div
        style={{
          border: '2px solid #0f766e',
          padding: '14px',
          borderRadius: '8px',
        }}
      >
        {/* Header with Hospital Logo */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #0f766e',
            paddingBottom: '10px',
            marginBottom: '12px',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '48px',
                height: '54px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #99f6e4',
                backgroundColor: '#f0fdfa',
                borderRadius: '8px',
                padding: '4px',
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
                  fontSize: '13.5pt',
                  fontWeight: 900,
                  color: '#0f172a',
                }}
              >
                گزارش فهرست شکایات و خطاهای بیمارستانی
              </div>
              <div
                style={{
                  fontSize: '9pt',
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
              fontSize: '8.5pt',
              lineHeight: 1.65,
              flexShrink: 0,
            }}
          >
            <div>
              <strong>تعداد پرونده‌ها: </strong>
              {toFaDigits(records.length)} مورد
            </div>
            <div>
              <strong>تاریخ چاپ: </strong>
              {nowStr}
            </div>
          </div>
        </div>

        {/* Records Table */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '8pt',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#f0fdfa', color: '#0f172a' }}>
              <th style={{ border: '1px solid #475569', padding: '5px' }}>#</th>
              <th style={{ border: '1px solid #475569', padding: '5px' }}>
                سریال و تاریخ ثبت
              </th>
              <th style={{ border: '1px solid #475569', padding: '5px' }}>
                بخش و روش ثبت
              </th>
              <th style={{ border: '1px solid #475569', padding: '5px' }}>
                بیمار / تکمیل‌کننده
              </th>
              <th style={{ border: '1px solid #475569', padding: '5px' }}>
                اولویت و وضعیت
              </th>
              <th style={{ border: '1px solid #475569', padding: '5px' }}>
                شرح مساله و محورها
              </th>
              <th style={{ border: '1px solid #475569', padding: '5px' }}>
                اقدام اصلاحی و مسئولین
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((r, idx) => {
              const stLabel =
                STATUS_CONFIG[normalizeStatus(r.status)]?.label || 'در انتظار بررسی';
              const sevLabel =
                SEVERITY_CONFIG[normalizeSeverity(r.severity)]?.label ||
                'بدون اولویت';
              const dl = formatActionDeadline({
                deadlineType: r.deadlineType || 'single',
                deadlineSingleDate: r.deadlineSingleDate || '—',
                deadlineStartDate: r.deadlineStartDate || '—',
                deadlineEndDate: r.deadlineEndDate || '—',
              });
              const actionTxt =
                r.correctiveAction && r.correctiveAction !== '—'
                  ? r.correctiveAction
                  : r.followUpNote && r.followUpNote !== '—'
                  ? r.followUpNote
                  : '—';

              return (
                <tr key={r.id}>
                  <td
                    style={{
                      border: '1px solid #64748b',
                      padding: '4px',
                      textAlign: 'center',
                    }}
                  >
                    {toFaDigits(idx + 1)}
                  </td>
                  <td
                    style={{
                      border: '1px solid #64748b',
                      padding: '4px 5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: 'monospace',
                        fontWeight: 800,
                        color: '#0f766e',
                      }}
                      dir="ltr"
                    >
                      {r.serial}
                    </div>
                    <div style={{ fontSize: '7.5pt', color: '#475569' }}>
                      {r.registerDateTime}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 5px' }}>
                    <div style={{ fontWeight: 700 }}>{r.ward}</div>
                    <div style={{ fontSize: '7.5pt', color: '#475569' }}>
                      {r.submissionMethod || '—'}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 5px' }}>
                    <div style={{ fontWeight: 700 }}>{r.patientName}</div>
                    <div style={{ fontSize: '7.5pt', color: '#475569' }}>
                      ثبت: {r.formFillerName}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 5px' }}>
                    <div style={{ fontWeight: 700 }}>{sevLabel}</div>
                    <div style={{ fontSize: '7.5pt', color: '#475569' }}>
                      {stLabel}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 5px' }}>
                    <div style={{ whiteSpace: 'pre-wrap' }}>
                      {r.issueDescription}
                    </div>
                    {r.staffRoles && r.staffRoles.length > 0 && (
                      <div style={{ fontSize: '7.5pt', color: '#334155', marginTop: '2px' }}>
                        <strong>رده:</strong> {r.staffRoles.join('، ')}
                      </div>
                    )}
                    {r.processIssues && r.processIssues.length > 0 && (
                      <div style={{ fontSize: '7.5pt', color: '#0f766e', marginTop: '1px' }}>
                        <strong>فرآیندی:</strong> {r.processIssues.join('، ')}
                      </div>
                    )}
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 5px' }}>
                    <div>
                      <strong>اقدام:</strong> {actionTxt}
                    </div>
                    {r.actionExecutor && r.actionExecutor !== '—' && (
                      <div style={{ fontSize: '7.5pt' }}>
                        <strong>مجری:</strong> {r.actionExecutor}
                      </div>
                    )}
                    {r.followUpResponsible && r.followUpResponsible !== '—' && (
                      <div style={{ fontSize: '7.5pt' }}>
                        <strong>پیگیری:</strong> {r.followUpResponsible}
                      </div>
                    )}
                    {dl !== '—' && (
                      <div style={{ fontSize: '7.5pt' }}>
                        <strong>مهلت:</strong> {dl}
                      </div>
                    )}
                    {r.finalResult && r.finalResult !== '—' && (
                      <div style={{ fontSize: '7.5pt' }}>
                        <strong>نتیجه:</strong> {r.finalResult}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface StatsPrintSheetProps {
  records: ComplaintRecord[];
  periodLabel: string;
}

export const StatsPrintSheet: React.FC<StatsPrintSheetProps> = ({
  records,
  periodLabel,
}) => {
  const nowStr = getPersianNowParts().fullText;
  const total = records.length;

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
  const wCounts: Record<string, number> = {};
  WARDS.forEach((w) => (wCounts[w] = 0));

  const rCounts: Record<string, number> = {};
  ROLES.forEach((r) => (rCounts[r] = 0));

  const pCounts: Record<string, number> = {};
  PROCESS_ISSUES.forEach((p) => (pCounts[p] = 0));

  const mCounts: Record<string, number> = {};
  SUBMISSION_METHODS.forEach((m) => (mCounts[m] = 0));

  let morning = 0;
  let evening = 0;
  let night = 0;
  let unspecifiedShift = 0;

  records.forEach((item) => {
    if (wCounts[item.ward] !== undefined) wCounts[item.ward]++;
    if (item.submissionMethod && mCounts[item.submissionMethod] !== undefined) {
      mCounts[item.submissionMethod]++;
    }
    (item.staffRoles || []).forEach((r) => {
      if (rCounts[r] !== undefined) rCounts[r]++;
    });
    (item.processIssues || []).forEach((p) => {
      if (pCounts[p] !== undefined) pCounts[p]++;
    });
    const st = normalizeStatus(item.status);
    if (statusCounts[st] !== undefined) statusCounts[st]++;
    const sev = normalizeSeverity(item.severity);
    if (severityCounts[sev] !== undefined) severityCounts[sev]++;

    const shift = extractShiftFromIncident(item.incidentDateTime);
    if (shift === 'morning') morning++;
    else if (shift === 'evening') evening++;
    else if (shift === 'night') night++;
    else unspecifiedShift++;
  });

  const caWithAction = records.filter((r) =>
    Boolean(getRecordCorrectiveActionText(r))
  ).length;
  const caWithExecutor = records.filter((r) =>
    hasNonEmptyValue(r.actionExecutor)
  ).length;
  const caSingleDeadline = records.filter(
    (r) => getDeadlineKind(r) === 'single'
  ).length;
  const caRangeDeadline = records.filter(
    (r) => getDeadlineKind(r) === 'range'
  ).length;
  const caWithDeadline = caSingleDeadline + caRangeDeadline;
  const caWithFollowUpResp = records.filter((r) =>
    hasNonEmptyValue(r.followUpResponsible)
  ).length;
  const caWithFinalResult = records.filter((r) =>
    hasNonEmptyValue(r.finalResult)
  ).length;

  const groupFieldTop = (extractor: (r: ComplaintRecord) => string) => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      const val = extractor(r).trim();
      if (hasNonEmptyValue(val)) {
        map.set(val, (map.get(val) || 0) + 1);
      }
    });
    return Array.from(map.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  };
  const topExecutors = groupFieldTop((r) => r.actionExecutor || '');
  const topFollowUps = groupFieldTop((r) => r.followUpResponsible || '');

  const pct = (c: number) => (total > 0 ? Math.round((c / total) * 100) : 0);

  return (
    <div className="print-only-sheet" dir="rtl">
      <div
        style={{
          border: '2px solid #0f766e',
          padding: '15px',
          borderRadius: '8px',
        }}
      >
        {/* Header with Hospital Logo */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #0f766e',
            paddingBottom: '10px',
            marginBottom: '12px',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '50px',
                height: '56px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #99f6e4',
                backgroundColor: '#f0fdfa',
                borderRadius: '8px',
                padding: '4px',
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
                  fontSize: '13.5pt',
                  fontWeight: 900,
                  color: '#0f172a',
                }}
              >
                گزارش آماری و تحلیلی شکایات و خطاهای بیمارستانی
              </div>
              <div
                style={{
                  fontSize: '9pt',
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
              fontSize: '8.5pt',
              lineHeight: 1.7,
              flexShrink: 0,
            }}
          >
            <div>
              <strong>بازه زمانی: </strong>
              {periodLabel}
            </div>
            <div>
              <strong>تعداد کل پرونده‌ها: </strong>
              {toFaDigits(total)} مورد
            </div>
            <div>
              <strong>تاریخ گزارش: </strong>
              {nowStr}
            </div>
          </div>
        </div>

        {/* Summary Grid: Priority + Status + Shift */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              توزیع سطح اولویت
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <tbody>
                {(
                  ['immediate', 'urgent', 'priority_1', 'no_priority'] as const
                ).map((k) => (
                  <tr key={k}>
                    <td style={{ border: '1px solid #64748b', padding: '4px 6px' }}>
                      {SEVERITY_CONFIG[k].label}
                    </td>
                    <td
                      style={{
                        border: '1px solid #64748b',
                        padding: '4px 6px',
                        textAlign: 'center',
                      }}
                    >
                      {toFaDigits(severityCounts[k])} ({toFaDigits(pct(severityCounts[k]))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              وضعیت رسیدگی پرونده‌ها
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <tbody>
                {(Object.keys(STATUS_CONFIG) as ComplaintStatus[]).map((k) => (
                  <tr key={k}>
                    <td style={{ border: '1px solid #64748b', padding: '4px 6px' }}>
                      {STATUS_CONFIG[k].label}
                    </td>
                    <td
                      style={{
                        border: '1px solid #64748b',
                        padding: '4px 6px',
                        textAlign: 'center',
                      }}
                    >
                      {toFaDigits(statusCounts[k])} ({toFaDigits(pct(statusCounts[k]))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              توزیع شیفت وقوع
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <tbody>
                <tr>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px' }}>
                    شیفت صبح (۰۷ تا ۱۳:۳۰)
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px', textAlign: 'center' }}>
                    {toFaDigits(morning)}
                  </td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px' }}>
                    شیفت عصر (۱۳:۳۰ تا ۱۹:۳۰)
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px', textAlign: 'center' }}>
                    {toFaDigits(evening)}
                  </td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px' }}>
                    شیفت شب (۱۹:۳۰ تا ۰۷)
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px', textAlign: 'center' }}>
                    {toFaDigits(night)}
                  </td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px' }}>
                    فاقد ساعت ثبت‌شده
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '4px 6px', textAlign: 'center' }}>
                    {toFaDigits(unspecifiedShift)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Submission Methods + Process Issues */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              روش ثبت اولیه شکایت
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <tbody>
                {SUBMISSION_METHODS.map((m) => (
                  <tr key={m}>
                    <td style={{ border: '1px solid #64748b', padding: '4px 6px' }}>
                      {m}
                    </td>
                    <td
                      style={{
                        border: '1px solid #64748b',
                        padding: '4px 6px',
                        textAlign: 'center',
                        width: '72px',
                      }}
                    >
                      {toFaDigits(mCounts[m])} ({toFaDigits(pct(mCounts[m]))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              مشکلات فرآیندی (۸ محور)
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <tbody>
                {PROCESS_ISSUES.map((p) => (
                  <tr key={p}>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px' }}>
                      {p}
                    </td>
                    <td
                      style={{
                        border: '1px solid #64748b',
                        padding: '3px 6px',
                        textAlign: 'center',
                        width: '72px',
                      }}
                    >
                      {toFaDigits(pCounts[p])} ({toFaDigits(pct(pCounts[p]))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Wards + Staff Roles */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              فراوانی به تفکیک ۱۴ بخش بیمارستان
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <tbody>
                {WARDS.map((w) => (
                  <tr key={w}>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px' }}>
                      {w}
                    </td>
                    <td
                      style={{
                        border: '1px solid #64748b',
                        padding: '3px 6px',
                        textAlign: 'center',
                        width: '72px',
                      }}
                    >
                      {toFaDigits(wCounts[w])} ({toFaDigits(pct(wCounts[w]))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              فراوانی به تفکیک ۱۰ رده شغلی
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <tbody>
                {ROLES.map((r) => (
                  <tr key={r}>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px' }}>
                      {r}
                    </td>
                    <td
                      style={{
                        border: '1px solid #64748b',
                        padding: '3px 6px',
                        textAlign: 'center',
                        width: '72px',
                      }}
                    >
                      {toFaDigits(rCounts[r])} ({toFaDigits(pct(rCounts[r]))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Corrective Action Plan Breakdown */}
        <div style={{ marginTop: '12px' }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: '9pt',
              color: '#0f766e',
              marginBottom: '4px',
            }}
          >
            ۸. شاخص‌ها و تفکیک برنامه اقدام اصلاحی
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '10px',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8pt' }}>
              <tbody>
                {[
                  { label: 'دارای اقدام اصلاحی', count: caWithAction },
                  { label: 'دارای مسئول اجرا', count: caWithExecutor },
                  { label: 'دارای مهلت (تک‌تاریخ)', count: caSingleDeadline },
                  { label: 'دارای مهلت (بازه زمانی)', count: caRangeDeadline },
                  { label: 'فاقد مهلت اجرا', count: total - caWithDeadline },
                  { label: 'دارای مسئول پیگیری', count: caWithFollowUpResp },
                  { label: 'دارای نتیجه نهایی', count: caWithFinalResult },
                ].map((row) => (
                  <tr key={row.label}>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px' }}>
                      {row.label}
                    </td>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px', textAlign: 'center', width: '68px' }}>
                      {toFaDigits(row.count)} ({toFaDigits(pct(row.count))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8pt' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0fdfa' }}>
                  <th style={{ border: '1px solid #64748b', padding: '3px 6px', textAlign: 'right' }}>مسئولین اجرا</th>
                  <th style={{ border: '1px solid #64748b', padding: '3px 6px', width: '64px' }}>تعداد</th>
                </tr>
              </thead>
              <tbody>
                {(topExecutors.length > 0 ? topExecutors : [{ label: 'موردی ثبت نشده', count: 0 }]).map((item) => (
                  <tr key={item.label}>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px' }}>{item.label}</td>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px', textAlign: 'center' }}>
                      {toFaDigits(item.count)} ({toFaDigits(pct(item.count))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8pt' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0fdfa' }}>
                  <th style={{ border: '1px solid #64748b', padding: '3px 6px', textAlign: 'right' }}>مسئولین پیگیری</th>
                  <th style={{ border: '1px solid #64748b', padding: '3px 6px', width: '64px' }}>تعداد</th>
                </tr>
              </thead>
              <tbody>
                {(topFollowUps.length > 0 ? topFollowUps : [{ label: 'موردی ثبت نشده', count: 0 }]).map((item) => (
                  <tr key={item.label}>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px' }}>{item.label}</td>
                    <td style={{ border: '1px solid #64748b', padding: '3px 6px', textAlign: 'center' }}>
                      {toFaDigits(item.count)} ({toFaDigits(pct(item.count))}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

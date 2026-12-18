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
  const nowText = getPersianNowParts().fullText;

  return (
    <div className="print-only-sheet" dir="rtl">
      <div
        style={{
          border: '2px solid #0f766e',
          padding: '14px',
          borderRadius: '8px',
        }}
      >
        {/* Official Branded Header */}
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
              <div style={{ fontSize: '13.5pt', fontWeight: 900, color: '#0f172a' }}>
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
          <div style={{ textAlign: 'left', fontSize: '8.5pt', lineHeight: 1.65 }}>
            <div>
              <strong>تاریخ تهیه گزارش: </strong>
              {nowText}
            </div>
            <div>
              <strong>تعداد پرونده‌ها: </strong>
              {toFaDigits(records.length)} مورد
            </div>
          </div>
        </div>

        {/* Summary Table */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '8pt',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#0f766e', color: '#ffffff' }}>
              <th style={{ border: '1px solid #0f766e', padding: '5px' }}>
                ردیف
              </th>
              <th style={{ border: '1px solid #0f766e', padding: '5px' }}>
                سریال و زمان ثبت
              </th>
              <th style={{ border: '1px solid #0f766e', padding: '5px' }}>
                بخش و روش ثبت
              </th>
              <th style={{ border: '1px solid #0f766e', padding: '5px' }}>
                بیمار / تکمیل‌کننده
              </th>
              <th style={{ border: '1px solid #0f766e', padding: '5px' }}>
                اولویت و وضعیت
              </th>
              <th style={{ border: '1px solid #0f766e', padding: '5px' }}>
                شرح مساله و اقدام اصلاحی
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((r, idx) => {
              const sevMeta = SEVERITY_CONFIG[normalizeSeverity(r.severity)];
              const stMeta = STATUS_CONFIG[normalizeStatus(r.status)];
              const dl = formatActionDeadline({
                deadlineType: r.deadlineType || 'single',
                deadlineSingleDate: r.deadlineSingleDate || '—',
                deadlineStartDate: r.deadlineStartDate || '—',
                deadlineEndDate: r.deadlineEndDate || '—',
              });
              return (
                <tr
                  key={r.id}
                  style={{
                    backgroundColor: idx % 2 === 1 ? '#f8fafc' : '#ffffff',
                  }}
                >
                  <td
                    style={{
                      border: '1px solid #64748b',
                      padding: '5px',
                      textAlign: 'center',
                    }}
                  >
                    {toFaDigits(idx + 1)}
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '5px' }}>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700 }} dir="ltr">
                      {r.serial}
                    </div>
                    <div style={{ color: '#475569', fontSize: '7.5pt' }}>
                      {r.registerDateTime}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '5px' }}>
                    <div style={{ fontWeight: 700 }}>{r.ward}</div>
                    <div style={{ color: '#475569', fontSize: '7.5pt' }}>
                      {r.submissionMethod || '—'}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '5px' }}>
                    <div style={{ fontWeight: 700 }}>{r.patientName}</div>
                    <div style={{ color: '#475569', fontSize: '7.5pt' }}>
                      ثبت: {r.formFillerName}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '5px' }}>
                    <div style={{ fontWeight: 700 }}>{sevMeta.label}</div>
                    <div style={{ color: '#475569', fontSize: '7.5pt' }}>
                      {stMeta.label}
                    </div>
                  </td>
                  <td style={{ border: '1px solid #64748b', padding: '5px' }}>
                    <div>{r.issueDescription}</div>
                    {(() => {
                      const actionTxt = getRecordCorrectiveActionText(r);
                      const hasAnyCa =
                        Boolean(actionTxt) ||
                        hasNonEmptyValue(r.actionExecutor) ||
                        hasNonEmptyValue(r.followUpResponsible) ||
                        (dl && dl !== '—') ||
                        hasNonEmptyValue(r.finalResult);
                      if (!hasAnyCa) return null;
                      return (
                        <div
                          style={{
                            marginTop: '3px',
                            paddingTop: '3px',
                            borderTop: '1px dashed #cbd5e1',
                            fontSize: '7.5pt',
                            color: '#0f766e',
                          }}
                        >
                          {actionTxt && (
                            <div>
                              <strong>اقدام اصلاحی: </strong>
                              {actionTxt}
                            </div>
                          )}
                          <div>
                            {hasNonEmptyValue(r.actionExecutor)
                              ? `مجری: ${r.actionExecutor} `
                              : ''}
                            {hasNonEmptyValue(r.followUpResponsible)
                              ? `| پیگیری: ${r.followUpResponsible} `
                              : ''}
                            {dl && dl !== '—' ? `| مهلت: ${dl}` : ''}
                          </div>
                          {hasNonEmptyValue(r.finalResult) && (
                            <div style={{ color: '#0f172a' }}>
                              <strong>نتیجه نهایی: </strong>
                              {r.finalResult}
                            </div>
                          )}
                        </div>
                      );
                    })()}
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
  const total = records.length;
  const nowText = getPersianNowParts().fullText;

  let morning = 0;
  let evening = 0;
  let night = 0;
  let unspecified = 0;

  records.forEach((r) => {
    const s = extractShiftFromIncident(r.incidentDateTime);
    if (s === 'morning') morning++;
    else if (s === 'evening') evening++;
    else if (s === 'night') night++;
    else unspecified++;
  });

  const pct = (c: number) =>
    total > 0 ? `${toFaDigits(Math.round((c / total) * 100))}%` : '۰%';

  const activeWards = WARDS.map((w) => ({
    label: w,
    count: records.filter((r) => r.ward === w).length,
  })).filter((x) => x.count > 0);

  const activeRoles = ROLES.map((role) => ({
    label: role,
    count: records.filter((r) => (r.staffRoles || []).includes(role)).length,
  })).filter((x) => x.count > 0);

  const activeProcesses = PROCESS_ISSUES.map((proc) => ({
    label: proc,
    count: records.filter((r) => (r.processIssues || []).includes(proc)).length,
  })).filter((x) => x.count > 0);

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

  return (
    <div className="print-only-sheet" dir="rtl">
      <div
        style={{
          border: '2px solid #0f766e',
          padding: '16px',
          borderRadius: '8px',
        }}
      >
        {/* Official Branded Header */}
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
              <div style={{ fontSize: '14pt', fontWeight: 900, color: '#0f172a' }}>
                گزارش آماری و تحلیلی شکایات و خطاهای بیمارستانی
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
          <div style={{ textAlign: 'left', fontSize: '8.5pt', lineHeight: 1.7 }}>
            <div>
              <strong>بازه زمانی: </strong>
              {periodLabel}
            </div>
            <div>
              <strong>کل پرونده‌ها: </strong>
              {toFaDigits(total)} مورد
            </div>
            <div>
              <strong>تاریخ چاپ: </strong>
              {nowText}
            </div>
          </div>
        </div>

        {/* Row 1: Priority & Status side-by-side */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9.5pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              ۱. تفکیک سطح شدت / اولویت خطا
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8.5pt',
              }}
            >
              <tbody>
                {(
                  ['immediate', 'urgent', 'priority_1', 'no_priority'] as ComplaintSeverity[]
                ).map((sev) => {
                  const cnt = records.filter(
                    (r) => normalizeSeverity(r.severity) === sev
                  ).length;
                  return (
                    <tr key={sev}>
                      <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                        {SEVERITY_CONFIG[sev].label}
                      </td>
                      <td
                        style={{
                          border: '1px solid #475569',
                          padding: '4px 7px',
                          textAlign: 'center',
                          fontWeight: 700,
                        }}
                      >
                        {toFaDigits(cnt)} ({pct(cnt)})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9.5pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              ۲. وضعیت رسیدگی پرونده‌ها
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8.5pt',
              }}
            >
              <tbody>
                {(Object.keys(STATUS_CONFIG) as ComplaintStatus[]).map((st) => {
                  const cnt = records.filter(
                    (r) => normalizeStatus(r.status) === st
                  ).length;
                  return (
                    <tr key={st}>
                      <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                        {STATUS_CONFIG[st].label}
                      </td>
                      <td
                        style={{
                          border: '1px solid #475569',
                          padding: '4px 7px',
                          textAlign: 'center',
                          fontWeight: 700,
                        }}
                      >
                        {toFaDigits(cnt)} ({pct(cnt)})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Row 2: Submission Methods & Shifts */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9.5pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              ۳. توزیع روش ثبت اولیه شکایت
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8.5pt',
              }}
            >
              <tbody>
                {SUBMISSION_METHODS.map((m) => {
                  const cnt = records.filter((r) => r.submissionMethod === m).length;
                  return (
                    <tr key={m}>
                      <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                        {m}
                      </td>
                      <td
                        style={{
                          border: '1px solid #475569',
                          padding: '4px 7px',
                          textAlign: 'center',
                          fontWeight: 700,
                        }}
                      >
                        {toFaDigits(cnt)} ({pct(cnt)})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9.5pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              ۴. تفکیک شیفت وقوع اتفاق
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8.5pt',
              }}
            >
              <tbody>
                {[
                  { label: 'شیفت صبح (۰۷:۰۰ تا ۱۳:۳۰)', count: morning },
                  { label: 'شیفت عصر (۱۳:۳۰ تا ۱۹:۳۰)', count: evening },
                  { label: 'شیفت شب (۱۹:۳۰ تا ۰۷:۰۰)', count: night },
                  { label: 'فاقد ساعت وقوع ثبت‌شده', count: unspecified },
                ].map((row) => (
                  <tr key={row.label}>
                    <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                      {row.label}
                    </td>
                    <td
                      style={{
                        border: '1px solid #475569',
                        padding: '4px 7px',
                        textAlign: 'center',
                        fontWeight: 700,
                      }}
                    >
                      {toFaDigits(row.count)} ({pct(row.count)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Row 3: Wards, Roles, Process Issues */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: '9.5pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              ۵. فراوانی بخش‌های بیمارستان
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8.5pt',
              }}
            >
              <tbody>
                {(activeWards.length > 0
                  ? activeWards
                  : [{ label: 'داده‌ای ثبت نشده', count: 0 }]
                ).map((item) => (
                  <tr key={item.label}>
                    <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                      {item.label}
                    </td>
                    <td
                      style={{
                        border: '1px solid #475569',
                        padding: '4px 7px',
                        textAlign: 'center',
                        fontWeight: 700,
                      }}
                    >
                      {toFaDigits(item.count)} ({pct(item.count)})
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
                fontSize: '9.5pt',
                color: '#0f766e',
                marginBottom: '4px',
              }}
            >
              ۶. فراوانی رده‌های شغلی
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8.5pt',
              }}
            >
              <tbody>
                {(activeRoles.length > 0
                  ? activeRoles
                  : [{ label: 'موردی ثبت نشده', count: 0 }]
                ).map((item) => (
                  <tr key={item.label}>
                    <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                      {item.label}
                    </td>
                    <td
                      style={{
                        border: '1px solid #475569',
                        padding: '4px 7px',
                        textAlign: 'center',
                        fontWeight: 700,
                      }}
                    >
                      {toFaDigits(item.count)} ({pct(item.count)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Process Issues Table */}
        <div style={{ marginBottom: '12px' }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: '9.5pt',
              color: '#0f766e',
              marginBottom: '4px',
            }}
          >
            ۷. فراوانی مشکلات فرآیندی
          </div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '8.5pt',
            }}
          >
            <tbody>
              {(activeProcesses.length > 0
                ? activeProcesses
                : [{ label: 'موردی ثبت نشده', count: 0 }]
              ).map((item) => (
                <tr key={item.label}>
                  <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                    {item.label}
                  </td>
                  <td
                    style={{
                      border: '1px solid #475569',
                      padding: '4px 7px',
                      width: '100px',
                      textAlign: 'center',
                      fontWeight: 700,
                    }}
                  >
                    {toFaDigits(item.count)} ({pct(item.count)})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Section 8: Corrective Action Plan Metrics & Breakdown */}
        <div style={{ marginBottom: '12px' }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: '9.5pt',
              color: '#0f766e',
              marginBottom: '4px',
            }}
          >
            ۸. شاخص‌ها و تفکیک برنامه اقدام اصلاحی
          </div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '8.2pt',
              marginBottom: '8px',
            }}
          >
            <tbody>
              {[
                { label: 'دارای اقدام اصلاحی ثبت‌شده', count: caWithAction },
                { label: 'دارای مسئول اجرا', count: caWithExecutor },
                {
                  label: `دارای مهلت اجرا (تک‌تاریخ: ${toFaDigits(caSingleDeadline)} | بازه زمانی: ${toFaDigits(caRangeDeadline)} | بدون مهلت: ${toFaDigits(total - caWithDeadline)})`,
                  count: caWithDeadline,
                },
                { label: 'دارای مسئول پیگیری اقدام', count: caWithFollowUpResp },
                { label: 'دارای نتیجه نهایی', count: caWithFinalResult },
              ].map((row) => (
                <tr key={row.label}>
                  <td style={{ border: '1px solid #475569', padding: '4px 7px' }}>
                    {row.label}
                  </td>
                  <td
                    style={{
                      border: '1px solid #475569',
                      padding: '4px 7px',
                      width: '100px',
                      textAlign: 'center',
                      fontWeight: 700,
                    }}
                  >
                    {toFaDigits(row.count)} ({pct(row.count)})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#f0fdfa' }}>
                  <th
                    style={{
                      border: '1px solid #475569',
                      padding: '3px 6px',
                      textAlign: 'right',
                    }}
                  >
                    مسئولین اجرا
                  </th>
                  <th
                    style={{
                      border: '1px solid #475569',
                      padding: '3px 6px',
                      width: '78px',
                    }}
                  >
                    تعداد
                  </th>
                </tr>
              </thead>
              <tbody>
                {(topExecutors.length > 0
                  ? topExecutors
                  : [{ label: 'موردی ثبت نشده', count: 0 }]
                ).map((item) => (
                  <tr key={item.label}>
                    <td style={{ border: '1px solid #475569', padding: '3px 6px' }}>
                      {item.label}
                    </td>
                    <td
                      style={{
                        border: '1px solid #475569',
                        padding: '3px 6px',
                        textAlign: 'center',
                        fontWeight: 700,
                      }}
                    >
                      {toFaDigits(item.count)} ({pct(item.count)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '8pt',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#f0fdfa' }}>
                  <th
                    style={{
                      border: '1px solid #475569',
                      padding: '3px 6px',
                      textAlign: 'right',
                    }}
                  >
                    مسئولین پیگیری اقدام
                  </th>
                  <th
                    style={{
                      border: '1px solid #475569',
                      padding: '3px 6px',
                      width: '78px',
                    }}
                  >
                    تعداد
                  </th>
                </tr>
              </thead>
              <tbody>
                {(topFollowUps.length > 0
                  ? topFollowUps
                  : [{ label: 'موردی ثبت نشده', count: 0 }]
                ).map((item) => (
                  <tr key={item.label}>
                    <td style={{ border: '1px solid #475569', padding: '3px 6px' }}>
                      {item.label}
                    </td>
                    <td
                      style={{
                        border: '1px solid #475569',
                        padding: '3px 6px',
                        textAlign: 'center',
                        fontWeight: 700,
                      }}
                    >
                      {toFaDigits(item.count)} ({pct(item.count)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signature Footer */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
            fontSize: '8.5pt',
            textAlign: 'center',
            marginTop: '14px',
          }}
        >
          <div
            style={{
              border: '1px solid #64748b',
              borderRadius: '6px',
              padding: '8px 6px 28px',
            }}
          >
            <strong>تهیه‌کننده گزارش / کارشناس رسیدگی به شکایات</strong>
          </div>
          <div
            style={{
              border: '1px solid #64748b',
              borderRadius: '6px',
              padding: '8px 6px 28px',
            }}
          >
            <strong>تأیید مدیریت بیمارستان / کمیته بهبود کیفیت</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

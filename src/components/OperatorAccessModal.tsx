import React, { useState, useEffect } from 'react';
import { Check, Copy, Link2, UserCheck, X } from 'lucide-react';
import { OperatorProfile, WARDS } from '../types';

interface OperatorAccessModalProps {
  isOpen: boolean;
  operatorProfile: OperatorProfile;
  onSaveOperator: (profile: OperatorProfile) => void;
  onCopyText: (text: string, msg: string) => void;
  onClose: () => void;
}

export const OperatorAccessModal: React.FC<OperatorAccessModalProps> = ({
  isOpen,
  operatorProfile,
  onSaveOperator,
  onCopyText,
  onClose,
}) => {
  const [name, setName] = useState(operatorProfile.name);
  const [roleTitle, setRoleTitle] = useState(operatorProfile.roleTitle);
  const [defaultWard, setDefaultWard] = useState(operatorProfile.defaultWard);
  const [autoFillEnabled, setAutoFillEnabled] = useState(
    operatorProfile.autoFillEnabled
  );

  // Link generator fields
  const [linkStaffName, setLinkStaffName] = useState('');
  const [linkStaffRole, setLinkStaffRole] = useState('سوپروایزر بالینی');
  const [linkStaffWard, setLinkStaffWard] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(operatorProfile.name);
      setRoleTitle(operatorProfile.roleTitle);
      setDefaultWard(operatorProfile.defaultWard);
      setAutoFillEnabled(operatorProfile.autoFillEnabled);
    }
  }, [isOpen, operatorProfile]);

  if (!isOpen) return null;

  const handleSaveOperatorForm = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveOperator({
      name: name.trim(),
      roleTitle: roleTitle.trim(),
      defaultWard,
      autoFillEnabled,
    });
  };

  const handleCopyPersonalLink = () => {
    const targetName = (linkStaffName || name || 'مسئول رسیدگی').trim();
    const targetRole = (linkStaffRole || roleTitle || '').trim();
    const targetWard = linkStaffWard || defaultWard || '';

    const url = new URL(window.location.href);
    url.searchParams.set('filler', targetName);
    if (targetRole) url.searchParams.set('role', targetRole);
    if (targetWard) url.searchParams.set('ward', targetWard);

    onCopyText(
      url.toString(),
      `لینک اختصاصی «${targetName}» کپی شد؛ با باز کردن این لینک، نام او خودکار درج می‌شود`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs overflow-y-auto no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-2xl my-auto max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3.5 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400 shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تنظیم هویت خودکار ثبت‌کننده فرم
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                درج خودکار نام و سمت تکمیل‌کننده روی این دستگاه یا ساخت لینک
                اختصاصی
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <form onSubmit={handleSaveOperatorForm} className="space-y-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                روش اول: ذخیره پروفایل ثابت روی این دستگاه (موبایل / سیستم بخش)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    نام و نام خانوادگی ثبت‌کننده
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: سارا احمدی"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    سمت یا واحد سازمانی
                  </label>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="مثال: کارشناس رسیدگی به شکایات"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  بخش پیش‌فرض هنگام باز شدن فرم (اختیاری)
                </label>
                <select
                  value={defaultWard}
                  onChange={(e) => setDefaultWard(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                >
                  <option value="">بدون بخش پیش‌فرض (انتخاب دستی)</option>
                  {WARDS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoFillEnabled}
                  onChange={(e) => setAutoFillEnabled(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  درج خودکار نام و سمت من در تمام فرم‌های جدید روی این دستگاه
                </span>
              </label>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>ذخیره پروفایل دستگاه</span>
                </button>
              </div>
            </div>
          </form>

          {/* Personalized URL Builder */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Link2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>
                روش دوم: ساخت لینک اختصاصی برای هر سرپرستار یا مسئول بخش
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              می‌توانید برای هر همکار یک لینک اختصاصی بسازید تا وقتی روی گوشی
              خودش لینک را باز می‌کند، نام و بخش او به‌صورت خودکار در فرم ثبت
              شود.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={linkStaffName}
                onChange={(e) => setLinkStaffName(e.target.value)}
                placeholder="نام همکار (مثلاً: رضایی)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={linkStaffRole}
                onChange={(e) => setLinkStaffRole(e.target.value)}
                placeholder="سمت (مثلاً: سرپرستار)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              <select
                value={linkStaffWard}
                onChange={(e) => setLinkStaffWard(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="">همه بخش‌ها</option>
                {WARDS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleCopyPersonalLink}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 py-2 px-3 text-xs font-bold hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>کپی لینک اختصاصی با نام ثبت‌کننده خودکار</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

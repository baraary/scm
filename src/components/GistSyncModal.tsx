import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Loader2,
  Plus,
  RefreshCw,
  Rocket,
  Unplug,
  X,
} from 'lucide-react';
import { GistConfig } from '../types';
import { toFaDigits } from '../utils/jalali';
import {
  publishProjectToGitHub,
  PublishToGitHubResult,
} from '../services/githubRepoPublisher';

interface GistSyncModalProps {
  isOpen: boolean;
  gistConfig: GistConfig;
  syncState: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string;
  recordsCount: number;
  onCreateGist: (token: string, autoSync: boolean) => Promise<void>;
  onSaveAndSync: (
    token: string,
    gistId: string,
    autoSync: boolean
  ) => Promise<void>;
  onDisconnect: () => void;
  onCopyBundle: (token: string, gistId: string) => void;
  onClose: () => void;
}

export function sanitizeToken(raw: string): string {
  return String(raw || '')
    .replace(/[\s\u200B-\u200D\uFEFF]/g, '')
    .trim();
}

export function sanitizeGistId(raw: string): string {
  let str = String(raw || '')
    .replace(/[\s\u200B-\u200D\uFEFF]/g, '')
    .trim();
  if (str.includes('/')) {
    const parts = str.split('/').filter(Boolean);
    str = parts[parts.length - 1] || '';
  }
  return str.replace(/[^a-zA-Z0-9]/g, '');
}

export const GistSyncModal: React.FC<GistSyncModalProps> = ({
  isOpen,
  gistConfig,
  syncState,
  syncError,
  recordsCount,
  onCreateGist,
  onSaveAndSync,
  onDisconnect,
  onCopyBundle,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'gist' | 'repo'>('gist');

  // Tab 1: Gist Sync state
  const [token, setToken] = useState(gistConfig.token);
  const [gistId, setGistId] = useState(gistConfig.gistId);
  const [autoSync, setAutoSync] = useState(gistConfig.autoSync);
  const [isCreating, setIsCreating] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  // Tab 2: One-click GitHub Repo Code Push state (token kept in memory only)
  const [repoToken, setRepoToken] = useState(gistConfig.token);
  const [repoInput, setRepoInput] = useState('baraary/scm');
  const [repoBranch, setRepoBranch] = useState('');
  const [commitMessage, setCommitMessage] = useState(
    'به‌روزرسانی سامانه شکایات و خطاهای بیمارستان'
  );
  const [configureForPages, setConfigureForPages] = useState(true);
  const [includeWorkflow, setIncludeWorkflow] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStep, setPublishStep] = useState('');
  const [publishError, setPublishError] = useState('');
  const [publishResult, setPublishResult] =
    useState<PublishToGitHubResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setToken(gistConfig.token);
      setGistId(gistConfig.gistId);
      setAutoSync(gistConfig.autoSync);
      setShowPasteBox(false);
      setConfirmDisconnect(false);
      setRepoToken((prev) => prev || gistConfig.token);
      setPublishError('');
    }
  }, [isOpen, gistConfig]);

  if (!isOpen) return null;

  const isConfigured = Boolean(gistConfig.token && gistConfig.gistId);

  const handleQuickPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const parsed = JSON.parse(text.trim());
        if (parsed && parsed.hospSyncToken && parsed.hospSyncGistId) {
          const t = sanitizeToken(parsed.hospSyncToken);
          const g = sanitizeGistId(parsed.hospSyncGistId);
          setToken(t);
          setGistId(g);
          await onSaveAndSync(t, g, autoSync);
          return;
        }
      }
      setShowPasteBox(true);
    } catch {
      setShowPasteBox(true);
    }
  };

  const handleManualPasteApply = async () => {
    try {
      const parsed = JSON.parse(pasteText.trim());
      if (parsed && parsed.hospSyncToken && parsed.hospSyncGistId) {
        const t = sanitizeToken(parsed.hospSyncToken);
        const g = sanitizeGistId(parsed.hospSyncGistId);
        setToken(t);
        setGistId(g);
        setShowPasteBox(false);
        setPasteText('');
        await onSaveAndSync(t, g, autoSync);
      }
    } catch {
      // ignore invalid JSON
    }
  };

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      await onCreateGist(sanitizeToken(token), autoSync);
    } finally {
      setIsCreating(false);
    }
  };

  const handlePublishToRepo = async () => {
    setIsPublishing(true);
    setPublishError('');
    setPublishResult(null);
    setPublishStep('شروع انتقال کد به گیت‌هاب...');

    try {
      const res = await publishProjectToGitHub({
        token: sanitizeToken(repoToken || token),
        repoInput,
        branch: repoBranch,
        commitMessage,
        configureForPages,
        includeWorkflow,
        onProgress: (msg) => setPublishStep(msg),
      });
      setPublishResult(res);
      setPublishStep('');
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : 'خطای ناشناخته در انتقال به گیت‌هاب'
      );
      setPublishStep('');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPublishing) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3.5 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              اتصال به گیت‌هاب (داده‌ها و انتقال کد اپ)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              همگام‌سازی پرونده‌ها با Gist یا انتقال یکجای کد برنامه به ریپازیتوری شخصی
            </p>
          </div>
          <button
            type="button"
            disabled={isPublishing}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('gist')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'gist'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            <span>همگام‌سازی داده‌ها (Gist)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('repo')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'repo'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Rocket className="h-3.5 w-3.5" />
            <span>انتقال کد به ریپازیتوری</span>
          </button>
        </div>

        {activeTab === 'gist' ? (
          <>
            {/* Status Banner */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 mb-4">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {!isConfigured
                    ? 'وضعیت: متصل نیست (ذخیره محلی روی دستگاه)'
                    : syncState === 'syncing'
                    ? 'وضعیت: در حال تبادل داده با گیت‌هاب...'
                    : syncState === 'error'
                    ? `وضعیت: خطا (${syncError || 'عدم ارتباط'})`
                    : 'وضعیت: متصل و همگام‌شده با فضای ابری گیت‌هاب'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  آخرین همگام‌سازی: {gistConfig.lastSync || '—'}
                </div>
              </div>
              <span className="text-xs font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                {toFaDigits(recordsCount)} پرونده
              </span>
            </div>

            {/* Form Fields */}
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    توکن دسترسی گیت‌هاب (Personal Access Token)
                  </label>
                  <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    دارای دسترسی gist
                  </span>
                </div>
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    شناسه گیت‌هاب جیست (Gist ID)
                  </label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    خالی بگذارید و ساخت خودکار را بزنید
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={gistId}
                    onChange={(e) => setGistId(e.target.value)}
                    placeholder="a1b2c3d4e5f6g7h8i9j0..."
                    dir="ltr"
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={handleCreate}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isCreating ? 'در حال ساخت...' : 'ساخت خودکار Gist'}</span>
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  همگام‌سازی خودکار در پس‌زمینه پس از هر ثبت، ویرایش یا تغییر وضعیت
                </span>
              </label>
            </div>

            {/* Quick Device Transfer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3.5">
              <button
                type="button"
                onClick={() =>
                  onCopyBundle(sanitizeToken(token), sanitizeGistId(gistId))
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 py-2 px-3 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>کپی یکجای تنظیمات برای دستگاه دوم</span>
              </button>
              <button
                type="button"
                onClick={handleQuickPaste}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 py-2 px-3 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>جای‌گذاری سریع تنظیمات در این دستگاه</span>
              </button>
            </div>

            {showPasteBox && (
              <div className="mt-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  متن کپی‌شده از دستگاه اول را در کادر زیر الصاق (Paste) کنید:
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder='{"hospSyncToken":"...","hospSyncGistId":"..."}'
                    dir="ltr"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleManualPasteApply}
                    className="rounded-lg bg-teal-600 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    اعمال
                  </button>
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-2.5 mt-5 pt-3.5 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() =>
                  onSaveAndSync(
                    sanitizeToken(token),
                    sanitizeGistId(gistId),
                    autoSync
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-xs sm:text-sm py-2.5 px-4 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>ذخیره و همگام‌سازی دوطرفه (Sync)</span>
              </button>

              {isConfigured && (
                <>
                  {!confirmDisconnect ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDisconnect(true)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 font-semibold text-xs py-2.5 px-3.5 transition-colors cursor-pointer"
                    >
                      <Unplug className="h-3.5 w-3.5" />
                      <span>قطع اتصال</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onDisconnect();
                        setConfirmDisconnect(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600 text-white font-bold text-xs py-2.5 px-3.5 transition-colors cursor-pointer"
                    >
                      <span>تایید قطع اتصال؟</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          /* Tab 2: One-Click Code Push to GitHub Repository */
          <div className="space-y-3.5">
            <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/30 p-3 text-xs text-teal-900 dark:text-teal-200 leading-relaxed">
              <strong className="font-bold">نکته مهم:</strong>{' '}
              شناسه <span className="font-mono">Gist ID</span> فقط برای همگام‌سازی{' '}
              <strong>پرونده‌ها (داده‌ها)</strong> است. برای انتقال{' '}
              <strong>کدهای خود برنامه و لوگو</strong> به ریپازیتوری گیت‌هاب، کافیست نام
              ریپو و یک توکن دارای دسترسی <span className="font-mono font-bold">repo</span>{' '}
              وارد کنید (توکن شما در کد ذخیره یا ارسال نمی‌شود).
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  توکن گیت‌هاب (با دسترسی نوشتن در ریپازیتوری)
                </label>
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  نیازمند مجوز repo
                </span>
              </div>
              <input
                type="password"
                value={repoToken}
                onChange={(e) => setRepoToken(e.target.value)}
                placeholder="ghp_... یا github_pat_..."
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام یا لینک ریپازیتوری گیت‌هاب
                </label>
                <input
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="baraary/scm"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شاخه (اختیاری)
                </label>
                <div className="relative">
                  <GitBranch className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={repoBranch}
                    onChange={(e) => setRepoBranch(e.target.value)}
                    placeholder="پیش‌فرض ریپو"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pr-8 pl-2.5 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                پیام کامیت (Commit Message)
              </label>
              <input
                type="text"
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configureForPages}
                  onChange={(e) => setConfigureForPages(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  تنظیم خودکار <span className="font-mono">base</span> و تغییر منبع
                  GitHub Pages به GitHub Actions
                </span>
              </label>

              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeWorkflow}
                  onChange={(e) => setIncludeWorkflow(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  افزودن فایل انتشار خودکار GitHub Actions (در صورت نبود دسترسی{' '}
                  <span className="font-mono">workflow</span> خودکار رد می‌شود)
                </span>
              </label>
            </div>

            {isPublishing && publishStep && (
              <div className="flex items-center gap-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-3.5 py-2.5 text-xs font-bold text-teal-800 dark:text-teal-300">
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span>{publishStep}</span>
              </div>
            )}

            {publishError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{publishError}</span>
              </div>
            )}

            {publishResult && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 space-y-2 text-xs text-emerald-900 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    انتقال موفق! {toFaDigits(publishResult.fileCount)} فایل روی شاخه{' '}
                    <span className="font-mono">{publishResult.branch}</span> ثبت شد.
                  </span>
                </div>
                {publishResult.pagesWorkflowConfigured ? (
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    منبع GitHub Pages به‌صورت خودکار روی <strong>GitHub Actions</strong>{' '}
                    تنظیم شد. حدود ۱ تا ۲ دقیقه دیگر سایت به‌روزرسانی می‌شود.
                  </p>
                ) : (
                  <p className="text-[11px] text-amber-800 dark:text-amber-300">
                    نکته مهم: اگر صفحه سفید بود، یک‌بار در گیت‌هاب به{' '}
                    <span className="font-mono">Settings → Pages → Source</span> بروید و
                    گزینه <strong>GitHub Actions</strong> را انتخاب کنید.
                  </p>
                )}
                {publishResult.workflowSkippedDueToScope && (
                  <p className="text-[11px] text-amber-800 dark:text-amber-300">
                    توجه: فایل Workflow به دلیل نبود دسترسی{' '}
                    <span className="font-mono">workflow</span> روی توکن ارسال نشد.
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={publishResult.commitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-[11px] font-bold transition-colors"
                  >
                    <span>مشاهده کامیت در گیت‌هاب</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={publishResult.pagesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 px-2.5 py-1.5 text-[11px] font-bold transition-colors"
                  >
                    <span>آدرس GitHub Pages</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={isPublishing}
                onClick={handlePublishToRepo}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-xs sm:text-sm py-2.5 px-4 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال انتقال فایل‌ها به گیت‌هاب...</span>
                  </>
                ) : (
                  <>
                    <Rocket className="h-4 w-4" />
                    <span>انتقال یکجای کد و لوگو به ریپازیتوری گیت‌هاب</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

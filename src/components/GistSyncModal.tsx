import React, { useState, useEffect } from 'react';
import {
  Cloud,
  Copy,
  Download,
  Plus,
  RefreshCw,
  Unplug,
  X,
} from 'lucide-react';
import { GistConfig } from '../types';
import { toFaDigits } from '../utils/jalali';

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
  const [token, setToken] = useState(gistConfig.token);
  const [gistId, setGistId] = useState(gistConfig.gistId);
  const [autoSync, setAutoSync] = useState(gistConfig.autoSync);
  const [isCreating, setIsCreating] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setToken(gistConfig.token);
      setGistId(gistConfig.gistId);
      setAutoSync(gistConfig.autoSync);
      setShowPasteBox(false);
      setConfirmDisconnect(false);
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3.5 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              همگام‌سازی ابری دوطرفه با گیت‌هاب (GitHub Gist Sync)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              یکپارچه‌سازی خودکار پرونده‌ها، وضعیت پیگیری، بیمه‌ها و شمارنده سریال
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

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
      </div>
    </div>
  );
};

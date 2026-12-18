import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cloud,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Moon,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ActionDeadlineType,
  ComplaintRecord,
  ComplaintSeverity,
  ComplaintStatus,
  GIST_FILENAME,
  GistConfig,
  InsuranceItem,
  normalizeSeverity,
  normalizeStatus,
  OperatorProfile,
  PROCESS_ISSUES,
  ROLES,
  SEVERITY_CONFIG,
  STATUS_CONFIG,
  STORAGE_KEYS,
  SUBMISSION_METHODS,
  WARDS,
} from './types';
import {
  generateSerialPreview,
  getPersianNowParts,
  toEnDigits,
  toFaDigits,
} from './utils/jalali';
import { DateTimePickerModal } from './components/DateTimePickerModal';
import { RecordDetailModal } from './components/RecordDetailModal';
import { OperatorAccessModal } from './components/OperatorAccessModal';
import {
  GistSyncModal,
  sanitizeGistId,
  sanitizeToken,
} from './components/GistSyncModal';
import { StatsDashboard } from './components/StatsDashboard';
import { HospitalLogo } from './components/HospitalLogo';
import {
  ArchivePrintSheet,
  StatsPrintSheet,
} from './components/OfficialPrintReports';

interface ToastMessage {
  id: string;
  text: string;
  isError?: boolean;
  undoAction?: () => void;
}

function normalizeRecordData(r: Partial<ComplaintRecord>): ComplaintRecord {
  const corrAction =
    r.correctiveAction && r.correctiveAction !== '—'
      ? r.correctiveAction
      : r.followUpNote || '—';
  return {
    id: r.id || Date.now().toString(36),
    serial: r.serial || 'CMP-0000',
    createdAt: Number(r.createdAt || r.updatedAt || Date.now()),
    updatedAt: Number(r.updatedAt || Date.now()),
    ward: r.ward || '—',
    submissionMethod: r.submissionMethod || '—',
    patientName: r.patientName || 'ناشناس (ثبت نشده)',
    visitDate: r.visitDate || '—',
    registerDateTime: r.registerDateTime || '—',
    incidentDateTime: r.incidentDateTime || '—',
    visitReason: r.visitReason || '—',
    formFillerName: r.formFillerName || '—',
    fillerRole: r.fillerRole || '—',
    phone: r.phone || '—',
    staffRoles: Array.isArray(r.staffRoles) ? r.staffRoles : [],
    processIssues: Array.isArray(r.processIssues) ? r.processIssues : [],
    processOtherText: r.processOtherText || '—',
    issueDescription: r.issueDescription || '',
    suggestion: r.suggestion || '—',
    severity: normalizeSeverity(r.severity),
    status: normalizeStatus(r.status),
    correctiveAction: corrAction,
    actionExecutor: r.actionExecutor || '—',
    deadlineType: r.deadlineType === 'range' ? 'range' : 'single',
    deadlineSingleDate: r.deadlineSingleDate || '—',
    deadlineStartDate: r.deadlineStartDate || '—',
    deadlineEndDate: r.deadlineEndDate || '—',
    followUpResponsible: r.followUpResponsible || '—',
    finalResult: r.finalResult || '—',
    followUpNote: corrAction,
  };
}

export default function App() {
  // Navigation & Theme
  const [activeTab, setActiveTab] = useState<'form' | 'archive' | 'stats'>(
    'form'
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'light' ? 'light' : 'dark';
  });

  // Records, Insurances, Deleted IDs
  const [records, setRecords] = useState<ComplaintRecord[]>([]);
  const [insuranceList, setInsuranceList] = useState<InsuranceItem[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  // Operator Profile
  const [operatorProfile, setOperatorProfile] = useState<OperatorProfile>({
    name: '',
    roleTitle: '',
    defaultWard: '',
    autoFillEnabled: true,
  });
  const [isOperatorModalOpen, setIsOperatorModalOpen] =
    useState<boolean>(false);

  // Active Official PDF Print Job (Archive List or Stats Summary)
  const [printJob, setPrintJob] = useState<
    | null
    | { type: 'archive'; records: ComplaintRecord[] }
    | { type: 'stats'; records: ComplaintRecord[]; periodLabel: string }
  >(null);

  // Form State
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [currentSerial, setCurrentSerial] = useState<string>(() =>
    generateSerialPreview()
  );
  const [ward, setWard] = useState<string>('');
  const [submissionMethod, setSubmissionMethod] = useState<string>('');
  const [patientName, setPatientName] = useState<string>('');
  const [visitDate, setVisitDate] = useState<string>('');
  const [registerDateTime, setRegisterDateTime] = useState<string>(
    () => getPersianNowParts().fullText
  );
  const [incidentDateTime, setIncidentDateTime] = useState<string>('');
  const [visitReason, setVisitReason] = useState<string>('');
  const [formFillerName, setFormFillerName] = useState<string>('');
  const [fillerRole, setFillerRole] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedProcessIssues, setSelectedProcessIssues] = useState<string[]>(
    []
  );
  const [processOtherText, setProcessOtherText] = useState<string>('');
  const [issueDescription, setIssueDescription] = useState<string>('');
  const [suggestion, setSuggestion] = useState<string>('');
  const [recordSeverity, setRecordSeverity] =
    useState<ComplaintSeverity>('no_priority');
  const [recordStatus, setRecordStatus] = useState<ComplaintStatus>('pending');
  const [correctiveAction, setCorrectiveAction] = useState<string>('');
  const [actionExecutor, setActionExecutor] = useState<string>('');
  const [deadlineType, setDeadlineType] =
    useState<ActionDeadlineType>('single');
  const [deadlineSingleDate, setDeadlineSingleDate] = useState<string>('');
  const [deadlineStartDate, setDeadlineStartDate] = useState<string>('');
  const [deadlineEndDate, setDeadlineEndDate] = useState<string>('');
  const [followUpResponsible, setFollowUpResponsible] = useState<string>('');
  const [finalResult, setFinalResult] = useState<string>('');

  // Dropdown & Picker UI States
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState<boolean>(false);
  const [wardSearchQuery, setWardSearchQuery] = useState<string>('');
  const wardDropdownRef = useRef<HTMLDivElement>(null);
  const jsonRestoreInputRef = useRef<HTMLInputElement>(null);

  const [pickerConfig, setPickerConfig] = useState<{
    isOpen: boolean;
    target:
      | 'visitDate'
      | 'registerDateTime'
      | 'incidentDateTime'
      | 'deadlineSingle'
      | 'deadlineStart'
      | 'deadlineEnd';
    title: string;
    includeTime: boolean;
  }>({
    isOpen: false,
    target: 'visitDate',
    title: '',
    includeTime: false,
  });

  // Archive Filters & Detail Modal
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [wardFilter, setWardFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [processFilter, setProcessFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<
    'newest' | 'oldest' | 'ward' | 'severity'
  >('newest');
  const [viewingRecord, setViewingRecord] = useState<ComplaintRecord | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // GitHub Gist Cloud Sync State
  const [gistConfig, setGistConfig] = useState<GistConfig>({
    token: '',
    gistId: '',
    autoSync: true,
    lastSync: '',
  });
  const [syncState, setSyncState] = useState<
    'idle' | 'syncing' | 'synced' | 'error'
  >('idle');
  const [syncError, setSyncError] = useState<string>('');
  const [isGistModalOpen, setIsGistModalOpen] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const isSyncingRef = useRef<boolean>(false);
  const pendingSyncRef = useRef<boolean>(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (
    text: string,
    isError = false,
    undoAction?: () => void
  ) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    setToasts((prev) => [...prev, { id, text, isError, undoAction }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Sync theme to documentElement and meta[name="theme-color"]
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    const metaTheme = document.getElementById('metaThemeColor');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'dark' ? '#090d16' : '#0f766e'
      );
    }
  }, [theme]);

  // Initial Load from localStorage & URL parameters
  useEffect(() => {
    // Load Records
    let loadedRecords: ComplaintRecord[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        loadedRecords = parsed.map((r: Partial<ComplaintRecord>) =>
          normalizeRecordData(r)
        );
      }
    } catch {
      loadedRecords = [];
    }
    setRecords(loadedRecords);

    // Load Insurances
    try {
      const rawIns = localStorage.getItem(STORAGE_KEYS.INS_MENU);
      const parsedIns = rawIns ? JSON.parse(rawIns) : [];
      if (Array.isArray(parsedIns)) setInsuranceList(parsedIns);
    } catch {
      setInsuranceList([]);
    }

    // Load Deleted IDs
    try {
      const rawDel = localStorage.getItem(STORAGE_KEYS.DELETED_IDS);
      const parsedDel = rawDel ? JSON.parse(rawDel) : [];
      if (Array.isArray(parsedDel)) setDeletedIds(parsedDel);
    } catch {
      setDeletedIds([]);
    }

    // Load Operator Profile + Check URL query params (?filler=...&role=...&ward=...)
    let op: OperatorProfile = {
      name: '',
      roleTitle: '',
      defaultWard: '',
      autoFillEnabled: true,
    };
    try {
      const rawOp = localStorage.getItem(STORAGE_KEYS.OPERATOR);
      if (rawOp) {
        op = { ...op, ...JSON.parse(rawOp) };
      }
    } catch {
      // ignore
    }

    const params = new URLSearchParams(window.location.search);
    const urlFiller = params.get('filler');
    const urlRole = params.get('role');
    const urlWard = params.get('ward');

    if (urlFiller) {
      op = {
        name: urlFiller.trim(),
        roleTitle: urlRole ? urlRole.trim() : op.roleTitle,
        defaultWard: urlWard && WARDS.includes(urlWard) ? urlWard : op.defaultWard,
        autoFillEnabled: true,
      };
      localStorage.setItem(STORAGE_KEYS.OPERATOR, JSON.stringify(op));
    }
    setOperatorProfile(op);

    if (op.autoFillEnabled && op.name) {
      setFormFillerName(op.name);
      setFillerRole(op.roleTitle || '');
    }
    if (op.autoFillEnabled && op.defaultWard && WARDS.includes(op.defaultWard)) {
      setWard(op.defaultWard);
    }

    // Load Draft if not editing
    try {
      const rawDraft = localStorage.getItem(STORAGE_KEYS.DRAFT);
      if (rawDraft) {
        const d = JSON.parse(rawDraft);
        if (d.ward) setWard(d.ward);
        if (d.submissionMethod) setSubmissionMethod(d.submissionMethod);
        if (d.patientName) setPatientName(d.patientName);
        if (d.visitDate) setVisitDate(d.visitDate);
        if (d.incidentDateTime) setIncidentDateTime(d.incidentDateTime);
        if (d.visitReason) setVisitReason(d.visitReason);
        if (d.formFillerName) setFormFillerName(d.formFillerName);
        if (d.fillerRole) setFillerRole(d.fillerRole);
        if (d.phone) setPhone(d.phone);
        if (Array.isArray(d.selectedRoles)) setSelectedRoles(d.selectedRoles);
        if (Array.isArray(d.selectedProcessIssues))
          setSelectedProcessIssues(d.selectedProcessIssues);
        if (d.processOtherText) setProcessOtherText(d.processOtherText);
        if (d.issueDescription) setIssueDescription(d.issueDescription);
        if (d.suggestion) setSuggestion(d.suggestion);
        if (d.recordSeverity)
          setRecordSeverity(normalizeSeverity(d.recordSeverity));
        if (d.recordStatus) setRecordStatus(normalizeStatus(d.recordStatus));
        if (d.correctiveAction) setCorrectiveAction(d.correctiveAction);
        if (d.actionExecutor) setActionExecutor(d.actionExecutor);
        if (d.deadlineType === 'range' || d.deadlineType === 'single')
          setDeadlineType(d.deadlineType);
        if (d.deadlineSingleDate) setDeadlineSingleDate(d.deadlineSingleDate);
        if (d.deadlineStartDate) setDeadlineStartDate(d.deadlineStartDate);
        if (d.deadlineEndDate) setDeadlineEndDate(d.deadlineEndDate);
        if (d.followUpResponsible)
          setFollowUpResponsible(d.followUpResponsible);
        if (d.finalResult) setFinalResult(d.finalResult);
      }
    } catch {
      // ignore
    }

    // Load Gist Config
    try {
      const rawGist = localStorage.getItem(STORAGE_KEYS.GIST_CONFIG);
      if (rawGist) {
        const parsedGist = JSON.parse(rawGist);
        const cfg: GistConfig = {
          token: sanitizeToken(parsedGist.token || ''),
          gistId: sanitizeGistId(parsedGist.gistId || ''),
          autoSync: parsedGist.autoSync !== false,
          lastSync: parsedGist.lastSync || '',
        };
        setGistConfig(cfg);
        if (cfg.token && cfg.gistId) {
          setSyncState('synced');
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Auto-save draft when typing in New Record mode
  useEffect(() => {
    if (editingRecordId) return;
    const draft = {
      ward,
      submissionMethod,
      patientName,
      visitDate,
      incidentDateTime,
      visitReason,
      formFillerName,
      fillerRole,
      phone,
      selectedRoles,
      selectedProcessIssues,
      processOtherText,
      issueDescription,
      suggestion,
      recordSeverity,
      recordStatus,
      correctiveAction,
      actionExecutor,
      deadlineType,
      deadlineSingleDate,
      deadlineStartDate,
      deadlineEndDate,
      followUpResponsible,
      finalResult,
    };
    localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
  }, [
    editingRecordId,
    ward,
    submissionMethod,
    patientName,
    visitDate,
    incidentDateTime,
    visitReason,
    formFillerName,
    fillerRole,
    phone,
    selectedRoles,
    selectedProcessIssues,
    processOtherText,
    issueDescription,
    suggestion,
    recordSeverity,
    recordStatus,
    correctiveAction,
    actionExecutor,
    deadlineType,
    deadlineSingleDate,
    deadlineStartDate,
    deadlineEndDate,
    followUpResponsible,
    finalResult,
  ]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        wardDropdownRef.current &&
        !wardDropdownRef.current.contains(e.target as Node)
      ) {
        setIsWardDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Track real-time Online / Offline network status via navigator.onLine events
  // and automatically trigger Two-Way Merge with GitHub Gist upon reconnecting
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast('اتصال اینترنت برقرار شد (آنلاین)');
      try {
        const rawGist = localStorage.getItem(STORAGE_KEYS.GIST_CONFIG);
        if (rawGist) {
          const parsed = JSON.parse(rawGist);
          if (parsed.autoSync !== false && parsed.token && parsed.gistId) {
            syncWithGitHubGist(true);
          }
        }
      } catch {
        // ignore
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast('اتصال اینترنت قطع شد؛ ذخیره در حافظه آفلاین فعال است', true);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Trigger browser print dialog once an official print sheet mounts
  useEffect(() => {
    if (!printJob) return;
    const handleAfterPrint = () => {
      setPrintJob(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    const timer = window.setTimeout(() => {
      window.print();
    }, 120);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [printJob]);

  // Persistence helpers
  const persistAllLocal = (
    nextRecords: ComplaintRecord[],
    nextDeletedIds = deletedIds,
    nextInsurances = insuranceList
  ) => {
    setRecords(nextRecords);
    setDeletedIds(nextDeletedIds);
    setInsuranceList(nextInsurances);
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(nextRecords));
    localStorage.setItem(
      STORAGE_KEYS.DELETED_IDS,
      JSON.stringify(nextDeletedIds)
    );
    localStorage.setItem(
      STORAGE_KEYS.INS_MENU,
      JSON.stringify(nextInsurances)
    );
  };

  // GitHub Gist Two-Way Sync (Fixed Race Condition & Numeric Timestamp Sort)
  const syncWithGitHubGist = async (
    showSuccessNotification = false,
    overrideConfig?: GistConfig,
    overrideRecords?: ComplaintRecord[],
    overrideDeleted?: string[],
    overrideInsurances?: InsuranceItem[]
  ): Promise<boolean> => {
    const cfg = overrideConfig || gistConfig;
    if (!cfg.token || !cfg.gistId) return false;

    if (isSyncingRef.current) {
      pendingSyncRef.current = true;
      return false;
    }

    isSyncingRef.current = true;
    setSyncState('syncing');
    setSyncError('');

    const localRecs = overrideRecords ?? records;
    const localDel = overrideDeleted ?? deletedIds;
    const localIns = overrideInsurances ?? insuranceList;

    try {
      const bustUrl = `https://api.github.com/gists/${cfg.gistId}?_=${Date.now()}`;
      const getRes = await fetch(bustUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${cfg.token}`,
        },
        cache: 'no-store',
      });

      if (!getRes.ok) {
        throw new Error(
          getRes.status === 401
            ? 'توکن نامعتبر یا منقضی است (۴۰۱)'
            : getRes.status === 403
            ? 'توکن دسترسی gist ندارد (۴۰۳)'
            : getRes.status === 404
            ? 'شناسه Gist یافت نشد (۴۰۴)'
            : `خطای ارتباط (${getRes.status})`
        );
      }

      const gistData = await getRes.json();
      let remoteObj: {
        seqCounter?: number;
        records?: ComplaintRecord[];
        insuranceList?: InsuranceItem[];
        deletedIds?: string[];
      } = {};

      if (gistData.files) {
        const targetFile =
          gistData.files[GIST_FILENAME] || Object.values(gistData.files)[0];
        if (targetFile) {
          let rawContent = targetFile.content || '';
          if (targetFile.truncated && targetFile.raw_url) {
            const rawRes = await fetch(
              `${targetFile.raw_url}?_=${Date.now()}`,
              { cache: 'no-store' }
            );
            if (rawRes.ok) rawContent = await rawRes.text();
          }
          if (rawContent) {
            try {
              const parsed = JSON.parse(rawContent);
              if (parsed && typeof parsed === 'object') remoteObj = parsed;
            } catch {
              // ignore malformed remote json
            }
          }
        }
      }

      // 1. Merge deleted IDs
      const mergedDeletedSet = new Set<string>([
        ...localDel,
        ...(Array.isArray(remoteObj.deletedIds) ? remoteObj.deletedIds : []),
      ]);
      const mergedDeleted = Array.from(mergedDeletedSet);

      // 2. Merge records by id & updatedAt
      const recordMap = new Map<string, ComplaintRecord>();
      const remoteRecords = Array.isArray(remoteObj.records)
        ? remoteObj.records
        : [];
      remoteRecords.forEach((r) => {
        if (r && r.id && !mergedDeletedSet.has(r.id)) {
          recordMap.set(r.id, normalizeRecordData(r));
        }
      });

      localRecs.forEach((r) => {
        if (r && r.id && !mergedDeletedSet.has(r.id)) {
          const normalizedLocal = normalizeRecordData(r);
          const existing = recordMap.get(r.id);
          if (!existing) {
            recordMap.set(r.id, normalizedLocal);
          } else {
            const localTime = Number(r.updatedAt || 0);
            const remoteTime = Number(existing.updatedAt || 0);
            if (localTime >= remoteTime) {
              recordMap.set(r.id, normalizedLocal);
            }
          }
        }
      });

      // Fixed numeric sort by createdAt descending + ensure unique serials across offline devices
      const usedSerials = new Set<string>();
      const mergedRecords = Array.from(recordMap.values())
        .sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0))
        .map((rec) => {
          if (!usedSerials.has(rec.serial)) {
            usedSerials.add(rec.serial);
            return rec;
          }
          const deduplicatedSerial = `${rec.serial}-${rec.id
            .slice(-2)
            .toUpperCase()}`;
          usedSerials.add(deduplicatedSerial);
          return { ...rec, serial: deduplicatedSerial };
        })
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

      // 3. Merge insurance counts accurately
      const insMap = new Map<string, number>();
      const remoteIns = Array.isArray(remoteObj.insuranceList)
        ? remoteObj.insuranceList
        : [];
      remoteIns.forEach((item) => {
        if (item && item.name) insMap.set(item.name, item.count || 1);
      });
      localIns.forEach((item) => {
        if (item && item.name) {
          const prev = insMap.get(item.name) || 0;
          insMap.set(item.name, Math.max(prev, item.count || 1));
        }
      });
      const mergedInsurances = Array.from(insMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

      // 4. Merge sequence counter
      const localSeq = parseInt(
        localStorage.getItem(STORAGE_KEYS.SEQ) || '100',
        10
      );
      const remoteSeq = parseInt(String(remoteObj.seqCounter || '100'), 10);
      const mergedSeq = Math.max(
        localSeq,
        remoteSeq,
        100 + mergedRecords.length
      );
      localStorage.setItem(STORAGE_KEYS.SEQ, String(mergedSeq));

      // Save merged state locally
      persistAllLocal(mergedRecords, mergedDeleted, mergedInsurances);
      if (!editingRecordId) {
        setCurrentSerial(generateSerialPreview());
      }

      // 5. Push unified payload back to Gist
      const updatedPayload = {
        description: 'Hospital Patient Complaints Database (PWA Cloud Sync)',
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(
              {
                updatedAt: new Date().toISOString(),
                seqCounter: mergedSeq,
                records: mergedRecords,
                insuranceList: mergedInsurances,
                deletedIds: mergedDeleted,
              },
              null,
              2
            ),
          },
        },
      };

      const patchRes = await fetch(
        `https://api.github.com/gists/${cfg.gistId}`,
        {
          method: 'PATCH',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${cfg.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updatedPayload),
          cache: 'no-store',
        }
      );

      if (!patchRes.ok) {
        throw new Error(`خطا در بروزرسانی Gist (${patchRes.status})`);
      }

      const nextCfg: GistConfig = {
        ...cfg,
        lastSync: getPersianNowParts().fullText,
      };
      setGistConfig(nextCfg);
      localStorage.setItem(STORAGE_KEYS.GIST_CONFIG, JSON.stringify(nextCfg));
      setSyncState('synced');

      if (showSuccessNotification) {
        showToast(
          `همگام‌سازی موفق با گیت‌هاب (${toFaDigits(
            mergedRecords.length
          )} پرونده)`
        );
      }
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'خطا در ارتباط با گیت‌هاب';
      setSyncState('error');
      setSyncError(msg);
      if (showSuccessNotification) {
        showToast(msg, true);
      }
      return false;
    } finally {
      isSyncingRef.current = false;
      if (pendingSyncRef.current) {
        pendingSyncRef.current = false;
        setTimeout(() => {
          syncWithGitHubGist(false);
        }, 300);
      }
    }
  };

  // Create New Gist
  const handleCreateNewGist = async (token: string, autoSync: boolean) => {
    if (!token) {
      showToast('لطفاً ابتدا توکن دسترسی گیت‌هاب (PAT) را وارد کنید', true);
      return;
    }
    setSyncState('syncing');
    try {
      const payload = {
        description: 'Hospital Patient Complaints Database (PWA Cloud Sync)',
        public: false,
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(
              {
                updatedAt: new Date().toISOString(),
                seqCounter: parseInt(
                  localStorage.getItem(STORAGE_KEYS.SEQ) || '100',
                  10
                ),
                records,
                insuranceList,
                deletedIds,
              },
              null,
              2
            ),
          },
        },
      };

      const res = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`خطا در ساخت Gist (${res.status})`);
      }

      const data = await res.json();
      const nextCfg: GistConfig = {
        token,
        gistId: data.id,
        autoSync,
        lastSync: getPersianNowParts().fullText,
      };
      setGistConfig(nextCfg);
      localStorage.setItem(STORAGE_KEYS.GIST_CONFIG, JSON.stringify(nextCfg));
      setSyncState('synced');
      showToast(
        'دیتابیس خصوصی Gist ساخته شد! اکنون می‌توانید تنظیمات را برای دستگاه دوم کپی کنید'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در ساخت Gist';
      setSyncState('error');
      setSyncError(msg);
      showToast(msg, true);
    }
  };

  // Reset Form
  const clearFormControls = (keepOperatorDefaults = true) => {
    setEditingRecordId(null);
    setWard(
      keepOperatorDefaults &&
        operatorProfile.autoFillEnabled &&
        operatorProfile.defaultWard
        ? operatorProfile.defaultWard
        : ''
    );
    setSubmissionMethod('');
    setPatientName('');
    setVisitDate('');
    setRegisterDateTime(getPersianNowParts().fullText);
    setIncidentDateTime('');
    setVisitReason('');
    setFormFillerName(
      keepOperatorDefaults &&
        operatorProfile.autoFillEnabled &&
        operatorProfile.name
        ? operatorProfile.name
        : ''
    );
    setFillerRole(
      keepOperatorDefaults &&
        operatorProfile.autoFillEnabled &&
        operatorProfile.roleTitle
        ? operatorProfile.roleTitle
        : ''
    );
    setPhone('');
    setSelectedRoles([]);
    setSelectedProcessIssues([]);
    setProcessOtherText('');
    setIssueDescription('');
    setSuggestion('');
    setRecordSeverity('no_priority');
    setRecordStatus('pending');
    setCorrectiveAction('');
    setActionExecutor('');
    setDeadlineType('single');
    setDeadlineSingleDate('');
    setDeadlineStartDate('');
    setDeadlineEndDate('');
    setFollowUpResponsible('');
    setFinalResult('');
    setCurrentSerial(generateSerialPreview());
    localStorage.removeItem(STORAGE_KEYS.DRAFT);
  };

  // Toggle Role & Process Issue Selection
  const toggleRoleSelection = (roleName: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleName)
        ? prev.filter((r) => r !== roleName)
        : [...prev, roleName]
    );
  };

  const toggleProcessIssueSelection = (issueName: string) => {
    setSelectedProcessIssues((prev) =>
      prev.includes(issueName)
        ? prev.filter((p) => p !== issueName)
        : [...prev, issueName]
    );
  };

  // Submit Form (New or Edit)
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!ward) {
      showToast('لطفاً «نام بخش بیمارستان» را انتخاب کنید', true);
      setIsWardDropdownOpen(true);
      return;
    }

    if (!formFillerName.trim()) {
      showToast('لطفاً «نام تکمیل‌کننده فرم» را وارد کنید', true);
      return;
    }

    if (
      selectedProcessIssues.includes('سایر موارد') &&
      !processOtherText.trim()
    ) {
      showToast('لطفاً توضیحات بخش «سایر موارد فرآیندی» را بنویسید', true);
      return;
    }

    if (!issueDescription.trim()) {
      showToast('لطفاً «شرح مساله» را وارد کنید', true);
      return;
    }

    if (editingRecordId) {
      const prevRecord = records.find((r) => r.id === editingRecordId);

      const updatedItem: ComplaintRecord = {
        id: editingRecordId,
        serial: currentSerial,
        createdAt: prevRecord?.createdAt || Date.now(),
        updatedAt: Date.now(),
        ward,
        submissionMethod: submissionMethod.trim() || '—',
        patientName: patientName.trim() || 'ناشناس (ثبت نشده)',
        visitDate: visitDate.trim() || '—',
        registerDateTime: registerDateTime || getPersianNowParts().fullText,
        incidentDateTime: incidentDateTime.trim() || '—',
        visitReason: visitReason.trim() || '—',
        formFillerName: formFillerName.trim(),
        fillerRole: fillerRole.trim() || '—',
        phone: toFaDigits(phone.trim()) || '—',
        staffRoles: selectedRoles,
        processIssues: selectedProcessIssues,
        processOtherText: selectedProcessIssues.includes('سایر موارد')
          ? processOtherText.trim() || '—'
          : '—',
        issueDescription: issueDescription.trim(),
        suggestion: suggestion.trim() || '—',
        severity: recordSeverity,
        status: recordStatus,
        correctiveAction: correctiveAction.trim() || '—',
        actionExecutor: actionExecutor.trim() || '—',
        deadlineType,
        deadlineSingleDate: deadlineSingleDate.trim() || '—',
        deadlineStartDate: deadlineStartDate.trim() || '—',
        deadlineEndDate: deadlineEndDate.trim() || '—',
        followUpResponsible: followUpResponsible.trim() || '—',
        finalResult: finalResult.trim() || '—',
        followUpNote: correctiveAction.trim() || '—',
      };

      const nextRecords = records.map((r) =>
        r.id === editingRecordId ? updatedItem : r
      );
      persistAllLocal(nextRecords, deletedIds, insuranceList);
      showToast(`تغییرات گزارش ${updatedItem.serial} با موفقیت ذخیره شد`);
      clearFormControls(true);

      if (gistConfig.autoSync && gistConfig.token && gistConfig.gistId) {
        syncWithGitHubGist(
          false,
          undefined,
          nextRecords,
          deletedIds,
          insuranceList
        );
      }
      return;
    }

    // Creating a brand-new record
    const nextSeq =
      parseInt(localStorage.getItem(STORAGE_KEYS.SEQ) || '100', 10) + 1;
    localStorage.setItem(STORAGE_KEYS.SEQ, String(nextSeq));

    const nowTs = Date.now();
    const newItem: ComplaintRecord = {
      id: nowTs.toString(36) + Math.random().toString(36).slice(2, 6),
      serial: currentSerial,
      createdAt: nowTs,
      updatedAt: nowTs,
      ward,
      submissionMethod: submissionMethod.trim() || '—',
      patientName: patientName.trim() || 'ناشناس (ثبت نشده)',
      visitDate: visitDate.trim() || '—',
      registerDateTime: registerDateTime || getPersianNowParts().fullText,
      incidentDateTime: incidentDateTime.trim() || '—',
      visitReason: visitReason.trim() || '—',
      formFillerName: formFillerName.trim(),
      fillerRole: fillerRole.trim() || '—',
      phone: toFaDigits(phone.trim()) || '—',
      staffRoles: selectedRoles,
      processIssues: selectedProcessIssues,
      processOtherText: selectedProcessIssues.includes('سایر موارد')
        ? processOtherText.trim() || '—'
        : '—',
      issueDescription: issueDescription.trim(),
      suggestion: suggestion.trim() || '—',
      severity: recordSeverity,
      status: recordStatus,
      correctiveAction: correctiveAction.trim() || '—',
      actionExecutor: actionExecutor.trim() || '—',
      deadlineType,
      deadlineSingleDate: deadlineSingleDate.trim() || '—',
      deadlineStartDate: deadlineStartDate.trim() || '—',
      deadlineEndDate: deadlineEndDate.trim() || '—',
      followUpResponsible: followUpResponsible.trim() || '—',
      finalResult: finalResult.trim() || '—',
      followUpNote: correctiveAction.trim() || '—',
    };

    const nextRecords = [newItem, ...records];
    persistAllLocal(nextRecords, deletedIds, insuranceList);
    showToast(`گزارش با سریال ${newItem.serial} ثبت نهایی شد`);
    clearFormControls(true);

    if (gistConfig.autoSync && gistConfig.token && gistConfig.gistId) {
      syncWithGitHubGist(
        false,
        undefined,
        nextRecords,
        deletedIds,
        insuranceList
      );
    }
  };

  // Start Editing a Record
  const handleStartEditRecord = (r: ComplaintRecord) => {
    const clean = (v?: string) =>
      !v || v === '—' || v === 'ناشناس (ثبت نشده)' || v === 'ثبت نشده'
        ? ''
        : v;

    setViewingRecord(null);
    setEditingRecordId(r.id);
    setCurrentSerial(r.serial);
    setWard(r.ward && r.ward !== '—' ? r.ward : '');
    setSubmissionMethod(clean(r.submissionMethod));
    setPatientName(clean(r.patientName));
    setVisitDate(clean(r.visitDate));
    setRegisterDateTime(r.registerDateTime || getPersianNowParts().fullText);
    setIncidentDateTime(clean(r.incidentDateTime));
    setVisitReason(clean(r.visitReason));
    setFormFillerName(clean(r.formFillerName));
    setFillerRole(clean(r.fillerRole));
    setPhone(clean(r.phone));
    setSelectedRoles(Array.isArray(r.staffRoles) ? r.staffRoles : []);
    setSelectedProcessIssues(
      Array.isArray(r.processIssues) ? r.processIssues : []
    );
    setProcessOtherText(clean(r.processOtherText));
    setIssueDescription(clean(r.issueDescription));
    setSuggestion(clean(r.suggestion));
    setRecordSeverity(normalizeSeverity(r.severity));
    setRecordStatus(normalizeStatus(r.status));
    setCorrectiveAction(clean(r.correctiveAction) || clean(r.followUpNote));
    setActionExecutor(clean(r.actionExecutor));
    setDeadlineType(r.deadlineType === 'range' ? 'range' : 'single');
    setDeadlineSingleDate(clean(r.deadlineSingleDate));
    setDeadlineStartDate(clean(r.deadlineStartDate));
    setDeadlineEndDate(clean(r.deadlineEndDate));
    setFollowUpResponsible(clean(r.followUpResponsible));
    setFinalResult(clean(r.finalResult));

    setActiveTab('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`پرونده ${r.serial} آماده ویرایش است`);
  };

  // Delete Record with Undo Toast
  const handleDeleteRecord = (id: string) => {
    const target = records.find((x) => x.id === id);
    if (!target) return;

    const nextRecords = records.filter((x) => x.id !== id);
    const nextDeleted = deletedIds.includes(id)
      ? deletedIds
      : [...deletedIds, id];
    persistAllLocal(nextRecords, nextDeleted, insuranceList);
    setConfirmDeleteId(null);

    showToast(`گزارش ${target.serial} حذف شد`, false, () => {
      const restoredRecords = [target, ...nextRecords].sort(
        (a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)
      );
      const restoredDeleted = nextDeleted.filter((d) => d !== id);
      persistAllLocal(restoredRecords, restoredDeleted, insuranceList);
      showToast(`گزارش ${target.serial} بازگردانی شد`);
    });

    if (gistConfig.autoSync && gistConfig.token && gistConfig.gistId) {
      syncWithGitHubGist(
        false,
        undefined,
        nextRecords,
        nextDeleted,
        insuranceList
      );
    }
  };

  // Offline JSON Backup & Restore (Safe Two-Way Merge without overwriting existing records)
  const handleExportJsonBackup = () => {
    if (records.length === 0 && insuranceList.length === 0) {
      showToast('هنوز اطلاعاتی برای پشتیبان‌گیری ثبت نشده است', true);
      return;
    }
    const backupPayload = {
      app: 'HospitalComplaintsPWA',
      version: 5,
      exportedAt: new Date().toISOString(),
      persianExportDate: getPersianNowParts().fullText,
      seqCounter: parseInt(localStorage.getItem(STORAGE_KEYS.SEQ) || '100', 10),
      records,
      insuranceList,
      deletedIds,
    };
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = toEnDigits(getPersianNowParts().dateOnlyText).replace(
      /\//g,
      '-'
    );
    a.href = url;
    a.download = `Hospital_Complaints_Backup_${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(
      `فایل پشتیبان JSON شامل ${toFaDigits(records.length)} پرونده دانلود شد`
    );
  };

  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rawText = String(reader.result || '');
        const parsed = JSON.parse(rawText);
        const importedRecords: Partial<ComplaintRecord>[] = Array.isArray(
          parsed
        )
          ? parsed
          : Array.isArray(parsed.records)
          ? parsed.records
          : [];

        if (
          importedRecords.length === 0 &&
          !Array.isArray(parsed.insuranceList)
        ) {
          showToast('فایل انتخاب‌شده شامل پرونده معتبری نیست', true);
          return;
        }

        const mergedDeletedSet = new Set<string>([
          ...deletedIds,
          ...(Array.isArray(parsed.deletedIds) ? parsed.deletedIds : []),
        ]);

        const recordMap = new Map<string, ComplaintRecord>();
        records.forEach((r) => {
          if (r && r.id && !mergedDeletedSet.has(r.id)) {
            recordMap.set(r.id, r);
          }
        });

        let newlyAddedCount = 0;
        let updatedCount = 0;

        importedRecords.forEach((r) => {
          if (!r) return;
          const id =
            r.id ||
            Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          if (mergedDeletedSet.has(id)) return;

          const normalized = normalizeRecordData({ ...r, id });

          const existing = recordMap.get(id);
          if (!existing) {
            recordMap.set(id, normalized);
            newlyAddedCount++;
          } else if (normalized.updatedAt > Number(existing.updatedAt || 0)) {
            recordMap.set(id, normalized);
            updatedCount++;
          }
        });

        const mergedRecords = Array.from(recordMap.values()).sort(
          (a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)
        );

        const insMap = new Map<string, number>();
        insuranceList.forEach((item) => {
          if (item && item.name) insMap.set(item.name, item.count || 1);
        });
        if (Array.isArray(parsed.insuranceList)) {
          parsed.insuranceList.forEach((item: InsuranceItem) => {
            if (item && item.name) {
              const prev = insMap.get(item.name) || 0;
              insMap.set(item.name, Math.max(prev, item.count || 1));
            }
          });
        }
        const mergedInsurances = Array.from(insMap.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count);

        const localSeq = parseInt(
          localStorage.getItem(STORAGE_KEYS.SEQ) || '100',
          10
        );
        const importedSeq = parseInt(String(parsed.seqCounter || '100'), 10);
        const mergedSeq = Math.max(
          localSeq,
          importedSeq,
          100 + mergedRecords.length
        );
        localStorage.setItem(STORAGE_KEYS.SEQ, String(mergedSeq));

        const mergedDeleted = Array.from(mergedDeletedSet);
        persistAllLocal(mergedRecords, mergedDeleted, mergedInsurances);
        if (!editingRecordId) {
          setCurrentSerial(generateSerialPreview());
        }

        showToast(
          `بازیابی و ادغام موفق: ${toFaDigits(
            newlyAddedCount
          )} پرونده جدید افزوده و ${toFaDigits(updatedCount)} مورد بروزرسانی شد`
        );

        if (gistConfig.autoSync && gistConfig.token && gistConfig.gistId) {
          syncWithGitHubGist(
            false,
            undefined,
            mergedRecords,
            mergedDeleted,
            mergedInsurances
          );
        }
      } catch {
        showToast('خطا در خواندن فایل JSON؛ ساختار فایل معتبر نیست', true);
      }
    };
    reader.readAsText(file);
  };

  // Filtered & Sorted Archive List
  const severityWeight: Record<ComplaintSeverity, number> = {
    immediate: 4,
    urgent: 3,
    priority_1: 2,
    no_priority: 1,
  };

  const filteredRecords = records
    .filter((r) => {
      const normSev = normalizeSeverity(r.severity);
      const okWard = wardFilter === 'ALL' || r.ward === wardFilter;
      const okRole =
        roleFilter === 'ALL' || (r.staffRoles || []).includes(roleFilter);
      const okProcess =
        processFilter === 'ALL' ||
        (r.processIssues || []).includes(processFilter);
      const okStatus =
        statusFilter === 'ALL' || normalizeStatus(r.status) === statusFilter;
      const okSeverity =
        severityFilter === 'ALL' || normSev === severityFilter;

      const q = searchQuery.trim().toLowerCase();
      if (!q)
        return okWard && okRole && okProcess && okStatus && okSeverity;

      const blob = [
        r.serial,
        r.ward,
        r.submissionMethod,
        r.patientName,
        r.formFillerName,
        r.fillerRole,
        r.issueDescription,
        r.suggestion,
        r.processOtherText,
        r.correctiveAction,
        r.actionExecutor,
        r.followUpResponsible,
        r.finalResult,
        r.followUpNote,
        ...(r.staffRoles || []),
        ...(r.processIssues || []),
      ]
        .join(' ')
        .toLowerCase();

      return (
        okWard &&
        okRole &&
        okProcess &&
        okStatus &&
        okSeverity &&
        blob.includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') {
        return Number(a.createdAt || 0) - Number(b.createdAt || 0);
      }
      if (sortBy === 'ward') {
        return a.ward.localeCompare(b.ward, 'fa');
      }
      if (sortBy === 'severity') {
        const diff =
          severityWeight[normalizeSeverity(b.severity)] -
          severityWeight[normalizeSeverity(a.severity)];
        if (diff !== 0) return diff;
      }
      return Number(b.createdAt || 0) - Number(a.createdAt || 0);
    });

  // Form Completion Progress (Staff role is no longer mandatory; counts ward, fillerName, category/role, description)
  const computeFormProgress = () => {
    let score = 0;
    if (ward) score += 25;
    if (formFillerName.trim()) score += 25;
    if (selectedRoles.length > 0 || selectedProcessIssues.length > 0)
      score += 25;
    if (issueDescription.trim()) score += 25;
    return Math.max(10, score);
  };

  // Append Guide Chip prompt into Issue Description
  const handleAppendGuidePrompt = (promptLabel: string) => {
    const prefix = issueDescription.trim() ? `${issueDescription}\n` : '';
    setIssueDescription(`${prefix}• ${promptLabel}: `);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip pb-24 md:pb-12 bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md no-print">
        {/* Row 1: Brand + Action Controls */}
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5">
          {/* Brand Title with Harmonized Hospital Logo */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/80 border border-teal-500/40 p-1.5 shadow-2xs overflow-hidden">
              <HospitalLogo variant="app" className="h-full w-full" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[13px] sm:text-base font-bold leading-snug tracking-tight text-slate-900 dark:text-slate-100 truncate">
                سامانه ثبت و رسیدگی به شکایات بیمارستان
              </h1>
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                <span className="truncate">ثبت خطا و رسیدگی به شکایات</span>
                {operatorProfile.autoFillEnabled && operatorProfile.name && (
                  <>
                    <span className="shrink-0">·</span>
                    <span className="text-teal-700 dark:text-teal-300 font-semibold truncate">
                      ثبت‌کننده: {operatorProfile.name}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Operator Auto-Fill Button */}
            <button
              type="button"
              onClick={() => setIsOperatorModalOpen(true)}
              title="تنظیم ثبت‌کننده خودکار فرم"
              className="inline-flex h-9 sm:h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-2.5 sm:px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserCheck className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="hidden md:inline max-w-[120px] truncate">
                {operatorProfile.name
                  ? operatorProfile.name
                  : 'ثبت‌کننده خودکار'}
              </span>
            </button>

            {/* Quick Cloud Sync Trigger if Configured */}
            {gistConfig.token && gistConfig.gistId && (
              <button
                type="button"
                onClick={() => syncWithGitHubGist(true)}
                title="همگام‌سازی فوری با گیت‌هاب"
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw
                  className={`h-4 w-4 ${
                    syncState === 'syncing' ? 'animate-spin text-amber-500' : ''
                  }`}
                />
              </button>
            )}

            {/* GitHub Gist Modal Button + Real-time Online/Offline Visual Dot */}
            <button
              type="button"
              onClick={() => setIsGistModalOpen(true)}
              title={
                isOnline
                  ? 'وضعیت شبکه: آنلاین (آماده همگام‌سازی ابری)'
                  : 'وضعیت شبکه: آفلاین (ذخیره در حافظه دستگاه)'
              }
              className="inline-flex h-9 sm:h-10 items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-2.5 sm:px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span
                aria-label={isOnline ? 'آنلاین' : 'آفلاین'}
                className={`h-2.5 w-2.5 rounded-full shrink-0 transition-colors ${
                  isOnline
                    ? 'bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]'
                    : 'bg-rose-500 shadow-[0_0_0_3px_rgba(244,63,94,0.25)]'
                }`}
              />
              <Cloud
                className={`h-4 w-4 shrink-0 ${
                  syncState === 'synced'
                    ? 'text-emerald-500'
                    : syncState === 'error'
                    ? 'text-rose-500'
                    : 'text-slate-400'
                }`}
              />
              <span className="hidden sm:inline">
                {syncState === 'syncing'
                  ? 'در حال سینک...'
                  : syncState === 'synced'
                  ? 'متصل به ابر'
                  : 'سینک گیت‌هاب'}
              </span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title="تغییر تم روشن / تاریک"
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Desktop & Tablet Navigation Tabs (clean dedicated bar, never crowds top row) */}
        <div className="hidden md:block border-t border-slate-100 dark:border-slate-800/80">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className={`py-2.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'form'
                  ? 'border-teal-600 dark:border-teal-400 text-teal-700 dark:text-teal-300'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              ثبت شکایت / خطا
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('archive');
                if (
                  gistConfig.token &&
                  gistConfig.gistId &&
                  gistConfig.autoSync
                ) {
                  syncWithGitHubGist(false);
                }
              }}
              className={`py-2.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'archive'
                  ? 'border-teal-600 dark:border-teal-400 text-teal-700 dark:text-teal-300'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              آرشیو گزارش‌ها ({toFaDigits(records.length)})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('stats');
                if (
                  gistConfig.token &&
                  gistConfig.gistId &&
                  gistConfig.autoSync
                ) {
                  syncWithGitHubGist(false);
                }
              }}
              className={`py-2.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'stats'
                  ? 'border-teal-600 dark:border-teal-400 text-teal-700 dark:text-teal-300'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              داشبورد آمار و تحلیل
            </button>
          </nav>
        </div>

        {/* Form Progress Bar */}
        <div className="h-1 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
            style={{ width: `${computeFormProgress()}%` }}
          />
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 pt-5 no-print">
        {/* TAB 1: FORM */}
        {activeTab === 'form' && (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            {/* Editing Mode Banner */}
            {editingRecordId && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4">
                <div>
                  <div className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    حالت ویرایش گزارش:{' '}
                    <span className="font-mono" dir="ltr">
                      {currentSerial}
                    </span>
                  </div>
                  <div className="text-xs text-amber-800/90 dark:text-amber-300/80 mt-0.5">
                    اطلاعات مورد نظر یا وضعیت پیگیری را اصلاح کرده و در پایین
                    صفحه روی «ذخیره تغییرات ویرایش» بزنید.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearFormControls(true);
                    showToast('ویرایش گزارش لغو شد');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>لغو ویرایش</span>
                </button>
              </div>
            )}

            {/* CARD 1: Patient & Visit Information */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-sm shrink-0">
                    ۱
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      بخش اول: مشخصات بیمار، اطلاعات مراجعه و ثبت‌کننده
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      انتخاب بخش بیمارستان، روش ثبت اولیه، اطلاعات مراجعه و
                      مشخصات تکمیل‌کننده فرم
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* 14 Wards Searchable Dropdown */}
                <div ref={wardDropdownRef} className="relative">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      نام بخش بیمارستان
                    </label>
                    <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      الزامی
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsWardDropdownOpen((o) => !o);
                      setWardSearchQuery('');
                    }}
                    className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      ward
                        ? 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    <span>{ward || 'انتخاب بخش بیمارستان...'}</span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>

                  {isWardDropdownOpen && (
                    <div className="absolute right-0 left-0 top-full mt-1.5 z-40 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-xl">
                      <div className="relative mb-2">
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={wardSearchQuery}
                          onChange={(e) => setWardSearchQuery(e.target.value)}
                          placeholder="جستجوی نام بخش..."
                          autoFocus
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 pr-8 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                        />
                      </div>
                      <div className="max-h-56 overflow-y-auto space-y-1">
                        {WARDS.filter((w) =>
                          w
                            .toLowerCase()
                            .includes(wardSearchQuery.trim().toLowerCase())
                        ).map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => {
                              setWard(w);
                              setIsWardDropdownOpen(false);
                            }}
                            className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              ward === w
                                ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span>{w}</span>
                            {ward === w && <Check className="h-3.5 w-3.5" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Initial Submission Method Selector */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="submissionMethod"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      روش ثبت اولیه شکایت
                    </label>
                    <span className="text-[11px] text-teal-600 dark:text-teal-400">
                      نحوه دریافت گزارش
                    </span>
                  </div>
                  <select
                    id="submissionMethod"
                    value={submissionMethod}
                    onChange={(e) => setSubmissionMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="">انتخاب روش ثبت اولیه...</option>
                    {SUBMISSION_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Patient Name */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="patientName"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      نام و نام خانوادگی بیمار
                    </label>
                    <span className="text-[11px] text-slate-400">
                      در صورت تمایل
                    </span>
                  </div>
                  <input
                    id="patientName"
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="مثال: علی محمدی (یا خالی برای ثبت ناشناس)"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                {/* Visit Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    تاریخ مراجعه یا بستری
                  </label>
                  <div
                    onClick={() =>
                      setPickerConfig({
                        isOpen: true,
                        target: 'visitDate',
                        title: 'انتخاب تاریخ مراجعه یا بستری',
                        includeTime: false,
                      })
                    }
                    className="relative cursor-pointer"
                  >
                    <input
                      type="text"
                      readOnly
                      value={visitDate}
                      placeholder="انتخاب تاریخ مراجعه..."
                      className="w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pr-3.5 pl-10 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-500 focus:outline-none"
                    />
                    <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Register Date & Time */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      تاریخ و ساعت ثبت گزارش
                    </label>
                    <span className="text-[11px] text-teal-600 dark:text-teal-400">
                      خودکار / قابل تغییر
                    </span>
                  </div>
                  <div
                    onClick={() =>
                      setPickerConfig({
                        isOpen: true,
                        target: 'registerDateTime',
                        title: 'تنظیم تاریخ و ساعت ثبت گزارش',
                        includeTime: true,
                      })
                    }
                    className="relative cursor-pointer"
                  >
                    <input
                      type="text"
                      readOnly
                      value={registerDateTime}
                      className="w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pr-3.5 pl-10 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-500 focus:outline-none"
                    />
                    <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Incident Date & Time */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      تاریخ و ساعت حدودی اتفاق
                    </label>
                    <span className="text-[11px] text-slate-400">
                      مبنای تحلیل شیفت
                    </span>
                  </div>
                  <div
                    onClick={() =>
                      setPickerConfig({
                        isOpen: true,
                        target: 'incidentDateTime',
                        title: 'انتخاب تاریخ و ساعت حدودی وقوع اتفاق',
                        includeTime: true,
                      })
                    }
                    className="relative cursor-pointer"
                  >
                    <input
                      type="text"
                      readOnly
                      value={incidentDateTime}
                      placeholder="انتخاب زمان وقوع اتفاق..."
                      className="w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pr-3.5 pl-10 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-500 focus:outline-none"
                    />
                    <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Visit Reason */}
                <div className="sm:col-span-2 lg:col-span-3">
                  <label
                    htmlFor="visitReason"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    علت مراجعه یا بستری
                  </label>
                  <input
                    id="visitReason"
                    type="text"
                    value={visitReason}
                    onChange={(e) => setVisitReason(e.target.value)}
                    placeholder="علت مراجعه یا بستری در بیمارستان را وارد کنید..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                {/* Form Filler Name + Auto-Fill Badge */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="formFillerName"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      نام تکمیل‌کننده فرم
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsOperatorModalOpen(true)}
                      className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      {operatorProfile.autoFillEnabled && operatorProfile.name
                        ? '✓ ثبت خودکار فعال (تغییر)'
                        : 'تنظیم ثبت خودکار'}
                    </button>
                  </div>
                  <input
                    id="formFillerName"
                    type="text"
                    required
                    value={formFillerName}
                    onChange={(e) => setFormFillerName(e.target.value)}
                    placeholder="نام و نام خانوادگی تکمیل‌کننده"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                {/* Filler Role / Unit */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="fillerRole"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      سمت / نسبت تکمیل‌کننده
                    </label>
                    <span className="text-[11px] text-slate-400">اختیاری</span>
                  </div>
                  <input
                    id="fillerRole"
                    type="text"
                    value={fillerRole}
                    onChange={(e) => setFillerRole(e.target.value)}
                    placeholder="مثال: خود بیمار / همراه بیمار / سرپرستار بخش"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                {/* Phone */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="phone"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      شماره تلفن تماس
                    </label>
                    <span className="text-[11px] text-slate-400">
                      در صورت تمایل
                    </span>
                  </div>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="۰۹۱۱XXXXXXX"
                    dir="ltr"
                    className="w-full text-right rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-500 focus:outline-none"
                  />
                </div>

              </div>
            </section>

            {/* CARD 2: Staff Roles (OPTIONAL + Added Pharmacy & Facilities) */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-sm shrink-0">
                    ۲
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                        بخش دوم: رده شغلی فرد مورد نارضایتی
                      </h2>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        · اختیاری (شامل داروخانه و تأسیسات)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      در صورتی که شکایت مربوط به عملکرد پرسنل است، یک یا چند رده
                      شغلی را انتخاب کنید (اجباری نیست)
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {ROLES.map((r) => {
                  const isChecked = selectedRoles.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleRoleSelection(r)}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 text-right text-xs font-bold transition-all cursor-pointer ${
                        isChecked
                          ? 'border-teal-600 dark:border-teal-400 bg-teal-50/90 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 shadow-2xs'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-teal-500/60'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border text-[11px] shrink-0 ${
                          isChecked
                            ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="leading-snug">{r}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* CARD 3: Process, Welfare & Nutritional Issues (NEW SECTION with Other Text Box) */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-sm shrink-0">
                    ۳
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                        بخش سوم: مشکلات فرآیندی
                      </h2>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        · اختیاری
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      انتخاب محورهای مربوط به امور رفاهی، کیفیت تغذیه، فرآیندهای
                      پذیرش، تجهیزات و سایر موارد
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PROCESS_ISSUES.map((proc) => {
                  const isChecked = selectedProcessIssues.includes(proc);
                  return (
                    <button
                      key={proc}
                      type="button"
                      onClick={() => toggleProcessIssueSelection(proc)}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 text-right text-xs font-bold transition-all cursor-pointer ${
                        isChecked
                          ? 'border-teal-600 dark:border-teal-400 bg-teal-50/90 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 shadow-2xs'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-teal-500/60'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border text-[11px] shrink-0 ${
                          isChecked
                            ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="leading-snug">{proc}</span>
                    </button>
                  );
                })}
              </div>

              {/* Conditional Box when "سایر موارد" is selected */}
              {selectedProcessIssues.includes('سایر موارد') && (
                <div className="mt-4 rounded-xl border border-teal-300 dark:border-teal-800/80 bg-teal-50/40 dark:bg-teal-950/30 p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="processOtherText"
                      className="text-xs font-bold text-teal-900 dark:text-teal-200"
                    >
                      توضیح «سایر موارد» فرآیندی / رفاهی
                    </label>
                    <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      الزامی در صورت انتخاب سایر موارد
                    </span>
                  </div>
                  <input
                    id="processOtherText"
                    type="text"
                    value={processOtherText}
                    onChange={(e) => setProcessOtherText(e.target.value)}
                    placeholder="موضوع یا مشکل فرآیندی مورد نظر خود را اینجا بنویسید..."
                    autoFocus
                    className="w-full rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              )}
            </section>

            {/* CARD 4: Issue Description & Suggestion */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-sm shrink-0">
                    ۴
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      بخش چهارم: شرح کامل مساله و پیشنهاد بهبود
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      ثبت جزئیات دقیق جهت بررسی در واحد رسیدگی به شکایات و ایمنی
                      بیمار
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="issueDescription"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      شرح مساله / خطا
                    </label>
                    <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      الزامی
                    </span>
                  </div>

                  {/* Interactive Guide Prompts */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    <span className="text-[11px] text-slate-400 ml-1">
                      افزودن سرفصل راهنما:
                    </span>
                    {[
                      'چه اتفاقی افتاد؟',
                      'در چه تاریخ و شیفتی؟',
                      'چه کسانی نقش داشتند؟',
                      'چطور پیگیری شد؟',
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleAppendGuidePrompt(chip)}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-teal-500 transition-colors cursor-pointer"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>

                  <textarea
                    id="issueDescription"
                    rows={5}
                    required
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                    placeholder="تا حد ممکن با بیشترین جزئیات پر شود..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="suggestion"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      پیشنهاد یا راهکار شما جهت بهبود خدمات
                    </label>
                    <span className="text-[11px] text-slate-400">اختیاری</span>
                  </div>
                  <textarea
                    id="suggestion"
                    rows={3}
                    value={suggestion}
                    onChange={(e) => setSuggestion(e.target.value)}
                    placeholder="پیشنهاد خود را برای جلوگیری از تکرار این مساله بنویسید..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* CARD 5: Severity, Corrective Action Plan, Deadline & Final Result */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 font-bold text-sm shrink-0">
                    ۵
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                        بخش پنجم: سطح شدت، برنامه اقدام اصلاحی و نتیجه
                      </h2>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        · اختیاری (در ثبت اولیه یا پیگیری بعدی قابل تکمیل است)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      تعیین اولویت رسیدگی، اقدام اصلاحی مد نظر، مسئول اجرا و
                      پیگیری، مهلت اجرا و نتیجه نهایی
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                {/* Severity / Priority Selector (4 options) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      سطح شدت / اولویت رسیدگی به خطا
                    </label>
                    <span className="text-[11px] text-slate-400">
                      تعیین اولویت بررسی در کمیته ایمنی بیمار
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(Object.keys(SEVERITY_CONFIG) as ComplaintSeverity[]).map(
                      (sev) => {
                        const sevMeta = SEVERITY_CONFIG[sev];
                        const isSelected = recordSeverity === sev;
                        return (
                          <button
                            key={sev}
                            type="button"
                            onClick={() => setRecordSeverity(sev)}
                            className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold transition-all cursor-pointer ${
                              isSelected
                                ? sevMeta.activeBtnClass
                                : sevMeta.inactiveBtnClass
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                  isSelected ? 'bg-current' : sevMeta.dotClass
                                }`}
                              />
                              <span>{sevMeta.label}</span>
                            </div>
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Follow-Up Status Selector (3 options) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      وضعیت رسیدگی پرونده
                    </label>
                    <span className="text-[11px] text-slate-400">
                      پیش‌فرض: در انتظار بررسی
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(Object.keys(STATUS_CONFIG) as ComplaintStatus[]).map(
                      (st) => {
                        const stMeta = STATUS_CONFIG[st];
                        const isSelected = recordStatus === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setRecordStatus(st)}
                            className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold transition-all cursor-pointer ${
                              isSelected
                                ? stMeta.activeBtnClass
                                : stMeta.inactiveBtnClass
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                  isSelected ? 'bg-current' : stMeta.dotClass
                                }`}
                              />
                              <span className="text-right leading-snug">
                                {stMeta.label}
                              </span>
                            </div>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Corrective Action */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="correctiveAction"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      اقدام اصلاحی
                    </label>
                    <span className="text-[11px] text-slate-400">اختیاری</span>
                  </div>
                  <textarea
                    id="correctiveAction"
                    rows={3}
                    value={correctiveAction}
                    onChange={(e) => setCorrectiveAction(e.target.value)}
                    placeholder="اقدام اصلاحی مد نظر که باید جهت رفع مشکل اجرا شود را شرح دهید..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                {/* Executor & Follow-Up Responsible */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="actionExecutor"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        مسئول اجرا
                      </label>
                      <span className="text-[11px] text-slate-400">
                        شخص مجری اقدام
                      </span>
                    </div>
                    <input
                      id="actionExecutor"
                      type="text"
                      value={actionExecutor}
                      onChange={(e) => setActionExecutor(e.target.value)}
                      placeholder="نام یا سمت فرد مسئول اجرای اقدام اصلاحی..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="followUpResponsible"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        مسئول پیگیری اقدام مد نظر
                      </label>
                      <span className="text-[11px] text-slate-400">
                        مدیر / سرپرستار / ناظر
                      </span>
                    </div>
                    <input
                      id="followUpResponsible"
                      type="text"
                      value={followUpResponsible}
                      onChange={(e) => setFollowUpResponsible(e.target.value)}
                      placeholder="نام مدیر، سرپرستار یا مسئول پیگیری..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Action Execution Deadline (Single Date OR Date Range) */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      مهلت اجرا
                    </label>
                    <div className="inline-flex rounded-xl bg-slate-200/80 dark:bg-slate-900 p-1 gap-1">
                      <button
                        type="button"
                        onClick={() => setDeadlineType('single')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          deadlineType === 'single'
                            ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        تک تاریخ (مثلاً مشکلات آنی)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeadlineType('range')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          deadlineType === 'range'
                            ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        بازه زمانی (از تاریخ تا تاریخ)
                      </button>
                    </div>
                  </div>

                  {deadlineType === 'single' ? (
                    <div>
                      <div
                        onClick={() =>
                          setPickerConfig({
                            isOpen: true,
                            target: 'deadlineSingle',
                            title: 'انتخاب تاریخ مهلت اجرای اقدام اصلاحی',
                            includeTime: false,
                          })
                        }
                        className="relative cursor-pointer"
                      >
                        <input
                          type="text"
                          readOnly
                          value={deadlineSingleDate}
                          placeholder="انتخاب تاریخ مهلت اجرا از تقویم شمسی..."
                          className="w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pr-3.5 pl-10 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-500 focus:outline-none"
                        />
                        <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          از تاریخ
                        </label>
                        <div
                          onClick={() =>
                            setPickerConfig({
                              isOpen: true,
                              target: 'deadlineStart',
                              title: 'انتخاب تاریخ شروع مهلت اجرا',
                              includeTime: false,
                            })
                          }
                          className="relative cursor-pointer"
                        >
                          <input
                            type="text"
                            readOnly
                            value={deadlineStartDate}
                            placeholder="انتخاب تاریخ شروع..."
                            className="w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pr-3.5 pl-10 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-500 focus:outline-none"
                          />
                          <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          تا تاریخ
                        </label>
                        <div
                          onClick={() =>
                            setPickerConfig({
                              isOpen: true,
                              target: 'deadlineEnd',
                              title: 'انتخاب تاریخ پایان مهلت اجرا',
                              includeTime: false,
                            })
                          }
                          className="relative cursor-pointer"
                        >
                          <input
                            type="text"
                            readOnly
                            value={deadlineEndDate}
                            placeholder="انتخاب تاریخ پایان..."
                            className="w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pr-3.5 pl-10 py-2.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-500 focus:outline-none"
                          />
                          <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Final Result */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="finalResult"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      نتیجه نهایی
                    </label>
                    <span className="text-[11px] text-slate-400">اختیاری</span>
                  </div>
                  <textarea
                    id="finalResult"
                    rows={3}
                    value={finalResult}
                    onChange={(e) => setFinalResult(e.target.value)}
                    placeholder="جمع‌بندی و نتیجه نهایی پس از اجرای اقدام اصلاحی و ارزیابی اثربخشی..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Serial Ticket Stub */}
            <div className="rounded-2xl border border-dashed border-teal-500/60 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  کد / سریال منحصر‌به‌فرد این گزارش
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  اختصاص خودکار به پرونده جهت پیگیری بعدی و درج در خروجی اکسل
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 px-3.5 py-2">
                <span
                  className="font-mono text-sm font-bold text-teal-900 dark:text-teal-200 tabular-nums"
                  dir="ltr"
                >
                  {currentSerial}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(currentSerial);
                    showToast(`سریال ${currentSerial} کپی شد`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  <span>کپی</span>
                </button>
              </div>
            </div>

            {/* Submit & Reset Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-3.5 px-6 text-sm sm:text-base font-bold shadow-sm transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>
                  {editingRecordId ? 'ذخیره تغییرات ویرایش' : 'ثبت نهایی گزارش'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const wasEditing = Boolean(editingRecordId);
                  clearFormControls(true);
                  showToast(
                    wasEditing ? 'ویرایش گزارش لغو شد' : 'فرم پاک‌سازی شد'
                  );
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 py-3.5 px-5 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{editingRecordId ? 'لغو ویرایش' : 'پاک‌سازی فرم'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: ARCHIVE & FOLLOW-UP */}
        {activeTab === 'archive' && (
          <div className="space-y-4">
            {/* Filters & Export Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                    فهرست شکایات ثبت‌شده و خروجی‌ها
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    جستجو، فیلتر چندبعدی و دریافت خروجی اکسل با لوگوی رسمی و چاپ
                    PDF
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Hidden file input for JSON restore */}
                  <input
                    ref={jsonRestoreInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJsonBackup}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={handleExportJsonBackup}
                    title="دریافت فایل پشتیبان کامل (.json) برای نگهداری آفلاین یا انتقال دستی بین سیستم‌ها"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-bold hover:border-teal-500 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    <span>پشتیبان (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => jsonRestoreInputRef.current?.click()}
                    title="بازیابی و ادغام هوشمند فایل پشتیبان (.json) بدون حذف پرونده‌های فعلی"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-bold hover:border-teal-500 transition-colors cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    <span>بازیابی (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (filteredRecords.length === 0) {
                        showToast('گزارشی برای چاپ PDF وجود ندارد', true);
                        return;
                      }
                      setPrintJob({
                        type: 'archive',
                        records: filteredRecords,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    <span>چاپ / PDF لیست</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const { exportRecordsToXLSX } = await import(
                        './services/excelExport'
                      );
                      const ok = await exportRecordsToXLSX(filteredRecords);
                      if (ok)
                        showToast('فایل اکسل (.xlsx) با لوگوی رسمی دانلود شد');
                      else
                        showToast('گزارشی برای خروجی اکسل وجود ندارد', true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>خروجی اکسل (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const { exportCorrectiveActionsXLSX } = await import(
                        './services/excelExport'
                      );
                      const ok = await exportCorrectiveActionsXLSX(
                        filteredRecords,
                        'فهرست فیلترشده بایگانی'
                      );
                      if (ok)
                        showToast(
                          'اکسل تخصصی اقدام‌های اصلاحی با لوگوی رسمی دانلود شد'
                        );
                      else
                        showToast('گزارشی برای خروجی وجود ندارد', true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 px-3.5 py-2 text-xs font-bold hover:bg-teal-100 transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>اکسل اقدام‌های اصلاحی</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const { exportRecordsToCSV } = await import(
                        './services/excelExport'
                      );
                      const ok = exportRecordsToCSV(filteredRecords);
                      if (ok)
                        showToast('فایل CSV سازگار با اکسل فارسی دانلود شد');
                      else showToast('گزارشی برای خروجی وجود ندارد', true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 px-3.5 py-2 text-xs font-bold hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>خروجی آفلاین (.csv)</span>
                  </button>
                </div>
              </div>

              {/* Filter Controls Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    جستجو در کل پرونده‌ها
                  </label>
                  <div className="relative">
                    <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="سریال، نام بیمار، تکمیل‌کننده، متن شکایت..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    فیلتر بخش بیمارستان
                  </label>
                  <select
                    value={wardFilter}
                    onChange={(e) => setWardFilter(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="ALL">همه بخش‌ها (۱۴ بخش)</option>
                    {WARDS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    فیلتر رده شغلی
                  </label>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="ALL">همه رده‌های شغلی (۱۰ رده)</option>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    وضعیت پیگیری
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                  >
                    <option value="ALL">همه وضعیت‌ها</option>
                    {(Object.keys(STATUS_CONFIG) as ComplaintStatus[]).map(
                      (st) => (
                        <option key={st} value={st}>
                          {STATUS_CONFIG[st].label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {/* Secondary Filter Bar: Process Filter + Severity Filter + Sort */}
              <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/70">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-500">
                      موضوع فرآیندی:
                    </span>
                    <select
                      value={processFilter}
                      onChange={(e) => setProcessFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <option value="ALL">همه موضوعات فرآیندی</option>
                      {PROCESS_ISSUES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-500">
                      سطح شدت:
                    </span>
                    <select
                      value={severityFilter}
                      onChange={(e) => setSeverityFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <option value="ALL">همه سطوح شدت</option>
                      {(
                        Object.keys(SEVERITY_CONFIG) as ComplaintSeverity[]
                      ).map((sev) => (
                        <option key={sev} value={sev}>
                          {SEVERITY_CONFIG[sev].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    مرتب‌سازی:
                  </span>
                  <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                    {(
                      [
                        { id: 'newest', label: 'جدیدترین' },
                        { id: 'severity', label: 'فوری‌ترین' },
                        { id: 'oldest', label: 'قدیمی‌ترین' },
                        { id: 'ward', label: 'بر اساس بخش' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSortBy(s.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                          sortBy === s.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Empty State */}
            {filteredRecords.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  هیچ گزارشی مطابق با فیلترهای انتخابی یافت نشد
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  پس از ثبت شکایت در تب اول، گزارش‌ها در این فهرست نمایش داده
                  می‌شوند.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('form')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>ثبت اولین گزارش</span>
                </button>
              </div>
            ) : (
              <>
                {/* Desktop Table View (md and up) */}
                <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300">
                          <th className="py-3.5 px-4 whitespace-nowrap">
                            سریال و وضعیت
                          </th>
                          <th className="py-3.5 px-4 whitespace-nowrap">بخش</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">
                            بیمار / تکمیل‌کننده
                          </th>
                          <th className="py-3.5 px-4">
                            رده شغلی و محور فرآیندی
                          </th>
                          <th className="py-3.5 px-4 whitespace-nowrap">
                            زمان ثبت
                          </th>
                          <th className="py-3.5 px-4 whitespace-nowrap">
                            عملیات
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                        {filteredRecords.map((r) => {
                          const stMeta =
                            STATUS_CONFIG[normalizeStatus(r.status)] ||
                            STATUS_CONFIG.pending;
                          const sevMeta =
                            SEVERITY_CONFIG[normalizeSeverity(r.severity)] ||
                            SEVERITY_CONFIG.no_priority;
                          return (
                            <tr
                              key={r.id}
                              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3.5 px-4 align-middle">
                                <div
                                  className="font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums"
                                  dir="ltr"
                                >
                                  {r.serial}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                  <span
                                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${stMeta.textClass}`}
                                  >
                                    <span
                                      className={`h-2 w-2 rounded-full shrink-0 ${stMeta.dotClass}`}
                                    />
                                    <span>{stMeta.label}</span>
                                  </span>
                                  <span className="text-slate-300 dark:text-slate-700">
                                    ·
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${sevMeta.textClass}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${sevMeta.dotClass}`}
                                    />
                                    <span>{sevMeta.label}</span>
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 align-middle font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {r.ward}
                              </td>
                              <td className="py-3.5 px-4 align-middle">
                                <div className="font-bold text-slate-900 dark:text-slate-100">
                                  {r.patientName}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  تکمیل‌کننده: {r.formFillerName}
                                  {r.submissionMethod &&
                                  r.submissionMethod !== '—'
                                    ? ` · ${r.submissionMethod}`
                                    : ''}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 align-middle max-w-xs">
                                {r.staffRoles && r.staffRoles.length > 0 && (
                                  <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                    رده: {r.staffRoles.join('، ')}
                                  </div>
                                )}
                                {r.processIssues &&
                                  r.processIssues.length > 0 && (
                                    <div className="text-[11px] text-teal-700 dark:text-teal-300 truncate mt-0.5">
                                      فرآیندی: {r.processIssues.join('، ')}
                                    </div>
                                  )}
                                {(!r.staffRoles ||
                                  r.staffRoles.length === 0) &&
                                  (!r.processIssues ||
                                    r.processIssues.length === 0) && (
                                    <span className="text-slate-400">—</span>
                                  )}
                              </td>
                              <td className="py-3.5 px-4 align-middle text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                {r.registerDateTime}
                              </td>
                              <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setViewingRecord(r)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>مشاهده</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditRecord(r)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 transition-colors cursor-pointer"
                                  >
                                    <span>ویرایش</span>
                                  </button>
                                  {confirmDeleteId === r.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteRecord(r.id)}
                                        className="rounded-lg bg-rose-600 text-white px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                                      >
                                        تایید حذف
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                                      >
                                        انصراف
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(r.id)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
                                    >
                                      <span>حذف</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Responsive Cards View (under md) */}
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {filteredRecords.map((r) => {
                    const stMeta =
                      STATUS_CONFIG[normalizeStatus(r.status)] ||
                      STATUS_CONFIG.pending;
                    const sevMeta =
                      SEVERITY_CONFIG[normalizeSeverity(r.severity)] ||
                      SEVERITY_CONFIG.no_priority;
                    return (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono text-xs font-bold text-teal-700 dark:text-teal-300 tabular-nums"
                            dir="ltr"
                          >
                            {r.serial}
                          </span>
                          <span className="inline-flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                            <span>{r.ward}</span>
                            <span>·</span>
                            <span
                              className={`inline-flex items-center gap-1 ${stMeta.textClass}`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${stMeta.dotClass}`}
                              />
                              <span>{stMeta.label}</span>
                            </span>
                            <span>·</span>
                            <span
                              className={`inline-flex items-center gap-1 ${sevMeta.textClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${sevMeta.dotClass}`}
                              />
                              <span>{sevMeta.label}</span>
                            </span>
                          </span>
                        </div>

                        <div>
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {r.patientName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            تکمیل‌کننده: {r.formFillerName} · {r.registerDateTime}
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                          {r.issueDescription}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setViewingRecord(r)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 py-2 text-xs font-bold text-slate-800 dark:text-slate-200"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>مشاهده</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditRecord(r)}
                            className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-50 dark:bg-blue-950/50 px-3 py-2 text-xs font-bold text-blue-700 dark:text-blue-300"
                          >
                            <span>ویرایش</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(r.id)}
                            className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400"
                          >
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: STATS DASHBOARD */}
        {activeTab === 'stats' && (
          <StatsDashboard
            records={records}
            onExportStatsExcel={async (filteredRecs, periodLabel) => {
              const { exportMultiSheetStatsXLSX } = await import(
                './services/excelExport'
              );
              const ok = await exportMultiSheetStatsXLSX(
                filteredRecs,
                periodLabel
              );
              if (ok)
                showToast('اکسل ۵ شیته آمار با لوگوی رسمی دانلود شد');
              else
                showToast(
                  'در بازه زمانی انتخاب‌شده گزارشی برای خروجی وجود ندارد',
                  true
                );
            }}
            onExportCorrectiveActionsExcel={async (
              filteredRecs,
              periodLabel
            ) => {
              const { exportCorrectiveActionsXLSX } = await import(
                './services/excelExport'
              );
              const ok = await exportCorrectiveActionsXLSX(
                filteredRecs,
                periodLabel
              );
              if (ok)
                showToast(
                  'اکسل تخصصی اقدام‌های اصلاحی با لوگوی رسمی دانلود شد'
                );
              else
                showToast(
                  'در بازه زمانی انتخاب‌شده گزارشی برای خروجی وجود ندارد',
                  true
                );
            }}
            onPrintStats={(filteredRecs, periodLabel) => {
              if (filteredRecs.length === 0) {
                showToast(
                  'در بازه زمانی انتخاب‌شده گزارشی برای چاپ وجود ندارد',
                  true
                );
                return;
              }
              setPrintJob({
                type: 'stats',
                records: filteredRecs,
                periodLabel,
              });
            }}
          />
        )}
      </main>

      {/* Official Branded A4 Print Sheets for Archive List & Stats Dashboard */}
      {!viewingRecord && printJob?.type === 'archive' && (
        <ArchivePrintSheet records={printJob.records} />
      )}
      {!viewingRecord && printJob?.type === 'stats' && (
        <StatsPrintSheet
          records={printJob.records}
          periodLabel={printJob.periodLabel}
        />
      )}

      {/* Bottom Navigation Bar (Mobile Only) */}
      <nav className="fixed bottom-0 right-0 left-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 md:hidden no-print">
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'form'
                ? 'text-teal-600 dark:text-teal-400 font-bold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <FileText className="h-5 w-5" />
            <span className="text-[11px] mt-1">ثبت شکایت</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'archive'
                ? 'text-teal-600 dark:text-teal-400 font-bold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <FileSpreadsheet className="h-5 w-5" />
            <span className="text-[11px] mt-1">
              آرشیو ({toFaDigits(records.length)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'stats'
                ? 'text-teal-600 dark:text-teal-400 font-bold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span className="text-[11px] mt-1">آمار و نمودار</span>
          </button>
        </div>
      </nav>

      {/* Date & Time Picker Modal */}
      <DateTimePickerModal
        isOpen={pickerConfig.isOpen}
        title={pickerConfig.title}
        initialValue={
          pickerConfig.target === 'visitDate'
            ? visitDate
            : pickerConfig.target === 'registerDateTime'
            ? registerDateTime
            : pickerConfig.target === 'incidentDateTime'
            ? incidentDateTime
            : pickerConfig.target === 'deadlineSingle'
            ? deadlineSingleDate
            : pickerConfig.target === 'deadlineStart'
            ? deadlineStartDate
            : deadlineEndDate
        }
        includeTime={pickerConfig.includeTime}
        isBirthDate={false}
        allowClear={pickerConfig.target !== 'registerDateTime'}
        onConfirm={(val) => {
          if (pickerConfig.target === 'visitDate') setVisitDate(val);
          else if (pickerConfig.target === 'registerDateTime')
            setRegisterDateTime(val);
          else if (pickerConfig.target === 'incidentDateTime')
            setIncidentDateTime(val);
          else if (pickerConfig.target === 'deadlineSingle')
            setDeadlineSingleDate(val);
          else if (pickerConfig.target === 'deadlineStart')
            setDeadlineStartDate(val);
          else if (pickerConfig.target === 'deadlineEnd')
            setDeadlineEndDate(val);
          setPickerConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        onClear={() => {
          if (pickerConfig.target === 'visitDate') setVisitDate('');
          else if (pickerConfig.target === 'incidentDateTime')
            setIncidentDateTime('');
          else if (pickerConfig.target === 'deadlineSingle')
            setDeadlineSingleDate('');
          else if (pickerConfig.target === 'deadlineStart')
            setDeadlineStartDate('');
          else if (pickerConfig.target === 'deadlineEnd')
            setDeadlineEndDate('');
          setPickerConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        onClose={() => setPickerConfig((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Record Detail Modal */}
      <RecordDetailModal
        record={viewingRecord}
        onClose={() => setViewingRecord(null)}
        onEdit={(rec) => handleStartEditRecord(rec)}
        onCopyText={(txt, msg) => {
          navigator.clipboard?.writeText(txt);
          showToast(msg);
        }}
      />

      {/* Operator Auto-Fill Modal */}
      <OperatorAccessModal
        isOpen={isOperatorModalOpen}
        operatorProfile={operatorProfile}
        onSaveOperator={(prof) => {
          setOperatorProfile(prof);
          localStorage.setItem(STORAGE_KEYS.OPERATOR, JSON.stringify(prof));
          if (prof.autoFillEnabled) {
            if (prof.name) setFormFillerName(prof.name);
            if (prof.roleTitle) setFillerRole(prof.roleTitle);
            if (prof.defaultWard && !ward) setWard(prof.defaultWard);
          }
          showToast('پروفایل ثبت‌کننده خودکار روی این دستگاه ذخیره شد');
          setIsOperatorModalOpen(false);
        }}
        onCopyText={(txt, msg) => {
          navigator.clipboard?.writeText(txt);
          showToast(msg);
        }}
        onClose={() => setIsOperatorModalOpen(false)}
      />

      {/* GitHub Gist Cloud Sync Modal */}
      <GistSyncModal
        isOpen={isGistModalOpen}
        gistConfig={gistConfig}
        syncState={syncState}
        syncError={syncError}
        recordsCount={records.length}
        onCreateGist={handleCreateNewGist}
        onSaveAndSync={async (token, gistId, autoSync) => {
          if (!token || !gistId) {
            showToast('لطفاً توکن و شناسه Gist را وارد کنید', true);
            return;
          }
          const nextCfg: GistConfig = {
            token,
            gistId,
            autoSync,
            lastSync: gistConfig.lastSync,
          };
          setGistConfig(nextCfg);
          localStorage.setItem(
            STORAGE_KEYS.GIST_CONFIG,
            JSON.stringify(nextCfg)
          );
          const ok = await syncWithGitHubGist(true, nextCfg);
          if (ok) setIsGistModalOpen(false);
        }}
        onDisconnect={() => {
          const emptyCfg: GistConfig = {
            token: '',
            gistId: '',
            autoSync: true,
            lastSync: '',
          };
          setGistConfig(emptyCfg);
          localStorage.setItem(
            STORAGE_KEYS.GIST_CONFIG,
            JSON.stringify(emptyCfg)
          );
          setSyncState('idle');
          showToast('اتصال ابری گیت‌هاب قطع شد');
        }}
        onCopyBundle={(token, gistId) => {
          if (!token || !gistId) {
            showToast('ابتدا اتصال Gist را برقرار کنید', true);
            return;
          }
          const bundle = JSON.stringify({
            hospSyncToken: token,
            hospSyncGistId: gistId,
          });
          navigator.clipboard?.writeText(bundle);
          showToast(
            'تنظیمات کپی شد! آن را برای دستگاه دوم بفرستید و دکمه جای‌گذاری سریع را بزنید'
          );
        }}
        onClose={() => setIsGistModalOpen(false)}
      />

      {/* Toast Notifications with Undo Support */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 w-[92%] max-w-md pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs font-bold shadow-lg border ${
              t.isError
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-700 dark:border-slate-300'
            }`}
          >
            <span>{t.text}</span>
            {t.undoAction && (
              <button
                type="button"
                onClick={() => {
                  t.undoAction?.();
                  setToasts((prev) => prev.filter((x) => x.id !== t.id));
                }}
                className="rounded-lg bg-teal-500 text-slate-950 px-2.5 py-1 text-[11px] font-bold hover:bg-teal-400 cursor-pointer shrink-0"
              >
                بازگردانی (Undo)
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

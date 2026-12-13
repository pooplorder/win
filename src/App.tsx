/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useMemo, useState} from 'react';
import {
  BarChart3,
  BookOpen,
  Brain,
  CalendarDays,
  CircleDot,
  Home,
  PenLine,
  PieChart,
  Presentation,
  Settings,
  ShieldAlert,
  Smartphone,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import {ApkTab} from './components/ApkTab';
import {CalendarTab} from './components/CalendarTab';
import {CopingSheet} from './components/CopingSheet';
import {CopingTab} from './components/CopingTab';
import {CosmicBackdrop} from './components/CosmicBackdrop';
import {CrisisSupportScreen} from './components/CrisisSupportScreen';
import {DisclaimerModal} from './components/DisclaimerModal';
import {HomeTab} from './components/HomeTab';
import {JournalTab} from './components/JournalTab';
import {LockScreen} from './components/LockScreen';
import {ObsessionsTab} from './components/ObsessionsTab';
import {ProgressTab} from './components/ProgressTab';
import {ResourcesTab} from './components/ResourcesTab';
import {SettingsTab} from './components/SettingsTab';
import {
  SIMPLE_INTENT_OPTIONS,
  SimpleModeHub,
  type SimpleIntentOption,
} from './components/SimpleModeHub';
import {StatsTab} from './components/StatsTab';
import {TherapistReportModal} from './components/TherapistReportModal';
import {TrendsTab} from './components/TrendsTab';
import {UyanikEyeMark} from './components/UyanikLogo';
import {useOnlineStatus} from './hooks/usePWAInstall';
import type {
  AgeGroup,
  AppMode,
  AppPreferences,
  BenchmarkSummary,
  CopingSession,
  CopingToolId,
  CrisisTier,
  JournalEntry,
  ObsessionCheckLog,
  ObsessionItem,
  PatternReport,
  ReminderSettings,
  ResearchConfig,
  SafetyPlan,
  SimpleIntentId,
  SusSubmission,
  SymptomScaleSubmission,
  TabId,
  UyanikState,
  ValueCategory,
  ValueStepLog,
} from './types/uyanik';
import {
  disablePinLock,
  enablePinLock,
  isWebAuthnAvailable,
  loadEncryptedState,
  loadPinMeta,
  registerBiometricPasskey,
  saveEncryptedState,
  verifyBiometricPasskey,
  verifyPin,
  type PinLockMeta,
} from './utils/crypto';
import {
  buildJuryDemoState,
  isDemoModeActive,
  loadDemoState,
  saveDemoState,
  setDemoModeActive,
} from './utils/demoData';
import {
  clearAllUyanikData,
  clearPlainUyanikStorage,
  computeStreaks,
  generateParticipantCode,
  getEffectiveParticipantCode,
  loadUyanikState,
  normalizeUyanikState,
  saveUyanikState,
  toDateKey,
} from './utils/storage';

const TABS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'home', label: 'Ana Ekran', icon: Home},
  {id: 'journal', label: 'Günlük Kayıt', icon: PenLine},
  {id: 'obsessions', label: 'Obsesyon', icon: Brain},
  {id: 'coping', label: 'Baş Etme', icon: CircleDot},
  {id: 'calendar', label: 'Takvim', icon: CalendarDays},
  {id: 'stats', label: 'İstatistik', icon: BarChart3},
  {id: 'trends', label: 'Eğilim', icon: PieChart},
  {id: 'progress', label: 'İlerleme', icon: TrendingUp},
  {id: 'resources', label: 'Kaynaklar', icon: BookOpen},
  {id: 'settings', label: 'Ayarlar', icon: Settings},
  {id: 'apk', label: 'APK', icon: Smartphone},
];

const APK_UNLOCK_STORAGE_KEY = 'uyanik_apk_unlocked_v1';

function loadApkUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(APK_UNLOCK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [pinMeta, setPinMeta] = useState<PinLockMeta | null>(() =>
    loadPinMeta(),
  );
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoModeActive());
  const [isLocked, setIsLocked] = useState<boolean>(() =>
    isDemoModeActive() ? false : Boolean(loadPinMeta()?.enabled),
  );

  const [state, setState] = useState<UyanikState>(() => {
    if (isDemoModeActive()) {
      const existing = loadDemoState();
      if (existing) return normalizeUyanikState(existing);
      const created = buildJuryDemoState(loadUyanikState().preferences);
      saveDemoState(created);
      return created;
    }
    return loadUyanikState();
  });

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [apkUnlocked, setApkUnlocked] = useState<boolean>(() =>
    loadApkUnlocked(),
  );
  const [selectedSimpleIntent, setSelectedSimpleIntent] =
    useState<SimpleIntentId | null>(null);
  const [anxietyLevel, setAnxietyLevel] = useState(3);
  const [activeTool, setActiveTool] = useState<CopingToolId | null>(null);
  const [showScopeModal, setShowScopeModal] = useState(false);
  const [showTherapistPdf, setShowTherapistPdf] = useState(false);
  const [crisisState, setCrisisState] = useState<{
    open: boolean;
    reason?: string;
    isSelfHarmUrgent?: boolean;
    tier?: CrisisTier;
  }>({open: false});
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);
  const isOnline = useOnlineStatus();

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.preferences.darkMode]);

  // Persist state: Demo Mode stays strictly isolated from real user storage
  useEffect(() => {
    if (isLocked) return;
    if (demoMode) {
      saveDemoState(state);
      return;
    }
    if (pinMeta?.enabled && unlockedPin) {
      void saveEncryptedState(unlockedPin, pinMeta, JSON.stringify(state));
      clearPlainUyanikStorage();
    } else if (!pinMeta?.enabled) {
      saveUyanikState(state);
    }
  }, [state, demoMode, isLocked, pinMeta, unlockedPin]);

  // Gentle local reminder scheduler
  useEffect(() => {
    if (!state.reminders.enabled || isLocked || demoMode) return;
    const check = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes(),
      ).padStart(2, '0')}`;
      const todayKey = toDateKey(now);
      const fireTag = `${todayKey}_${hhmm}`;
      if (state.reminders.lastFiredDateKey === fireTag) return;

      let msg: string | null = null;
      if (hhmm === state.reminders.journalTime) {
        msg =
          'Günlük öz-farkındalık kaydınız için kısa bir mola verebilirsiniz.';
      } else if (hhmm === state.reminders.copingTime) {
        msg =
          'Günün nefes veya dikkat kaydırma egzersizi için nazik hatırlatma.';
      }
      if (msg) {
        setReminderBanner(msg);
        setState((prev) => ({
          ...prev,
          reminders: {...prev.reminders, lastFiredDateKey: fireTag},
        }));
        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          new Notification('Uyanık · Nazik Hatırlatma', {
            body: msg,
            icon: '/pwa-192x192.png',
          });
        }
      }
    };
    const id = window.setInterval(check, 20000);
    return () => window.clearInterval(id);
  }, [state.reminders, isLocked, demoMode]);

  const streaks = useMemo(
    () => computeStreaks(state.entries, state.sessions),
    [state.entries, state.sessions],
  );

  const todayEntryCount = useMemo(() => {
    const todayKey = toDateKey(new Date());
    return state.entries.filter((e) => e.dateKey === todayKey).length;
  }, [state.entries]);

  const effectiveParticipantCode = useMemo(
    () => getEffectiveParticipantCode(state),
    [state],
  );

  const handleToggleDemoMode = (nextActive: boolean) => {
    if (nextActive) {
      // Save real state first if unlocked and not already in demo
      if (!demoMode && !isLocked) {
        if (pinMeta?.enabled && unlockedPin) {
          void saveEncryptedState(unlockedPin, pinMeta, JSON.stringify(state));
        } else if (!pinMeta?.enabled) {
          saveUyanikState(state);
        }
      }
      setDemoModeActive(true);
      setDemoMode(true);
      const existing = loadDemoState();
      const nextDemo = existing
        ? normalizeUyanikState(existing)
        : buildJuryDemoState(state.preferences);
      saveDemoState(nextDemo);
      setState(nextDemo);
      setIsLocked(false);
    } else {
      setDemoModeActive(false);
      setDemoMode(false);
      if (pinMeta?.enabled && !unlockedPin) {
        setIsLocked(true);
      } else if (pinMeta?.enabled && unlockedPin) {
        void loadEncryptedState(unlockedPin, pinMeta).then((raw) => {
          if (raw) {
            try {
              setState(
                normalizeUyanikState(JSON.parse(raw) as Partial<UyanikState>),
              );
              return;
            } catch {
              // ignore
            }
          }
          setState(loadUyanikState());
        });
      } else {
        setState(loadUyanikState());
      }
    }
  };

  const handleResetDemoData = () => {
    const freshDemo = buildJuryDemoState(state.preferences);
    saveDemoState(freshDemo);
    setState(freshDemo);
  };

  const handleUnlockWithPin = async (pin: string): Promise<boolean> => {
    if (!pinMeta) return false;
    const ok = await verifyPin(pin, pinMeta);
    if (!ok) return false;
    const raw = await loadEncryptedState(pin, pinMeta);
    if (raw) {
      try {
        setState(normalizeUyanikState(JSON.parse(raw) as Partial<UyanikState>));
      } catch {
        // fallback to current state
      }
    }
    setUnlockedPin(pin);
    setIsLocked(false);
    return true;
  };

  const handleUnlockWithBiometric = async (): Promise<boolean> => {
    if (!pinMeta) return false;
    const ok = await verifyBiometricPasskey(pinMeta);
    if (!ok) return false;
    setIsLocked(false);
    return true;
  };

  const handleEnablePin = async (pin: string) => {
    const meta = await enablePinLock(pin, JSON.stringify(state));
    clearPlainUyanikStorage();
    setPinMeta(meta);
    setUnlockedPin(pin);
  };

  const handleDisablePin = () => {
    disablePinLock();
    setPinMeta(null);
    setUnlockedPin(null);
    if (!demoMode) saveUyanikState(state);
  };

  const handleRegisterBiometric = async (): Promise<boolean> => {
    if (!pinMeta) return false;
    const updated = await registerBiometricPasskey(pinMeta);
    if (!updated) return false;
    setPinMeta(updated);
    return true;
  };

  const handleAcceptDisclaimer = (ageGroup: AgeGroup) => {
    setState((prev) => ({
      ...prev,
      acceptedDisclaimer: true,
      consentRecord: {
        accepted: true,
        acceptedAt: prev.consentRecord.acceptedAt || Date.now(),
        ageGroup,
      },
    }));
    setShowScopeModal(false);
  };

  const handleSaveEntry = (entry: JournalEntry) => {
    setState((prev) => ({
      ...prev,
      entries: [...prev.entries, entry],
    }));
  };

  const handleDeleteEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
    }));
  };

  const handleCompleteSession = (session: CopingSession) => {
    setState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, session],
    }));
  };

  const handleAddObsessionItem = (item: ObsessionItem) => {
    setState((prev) => ({
      ...prev,
      obsessionItems: [...prev.obsessionItems, item],
    }));
  };

  const handleDeleteObsessionItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      obsessionItems: prev.obsessionItems.filter((item) => item.id !== id),
      obsessionLogs: prev.obsessionLogs.filter((log) => log.obsessionId !== id),
    }));
  };

  const handleAddObsessionLog = (log: ObsessionCheckLog) => {
    setState((prev) => ({
      ...prev,
      obsessionLogs: [...prev.obsessionLogs, log],
    }));
  };

  const handleToggleValue = (cat: ValueCategory) => {
    setState((prev) => {
      const exists = prev.selectedValues.includes(cat);
      const next = exists
        ? prev.selectedValues.length > 1
          ? prev.selectedValues.filter((c) => c !== cat)
          : prev.selectedValues
        : [...prev.selectedValues, cat];
      return {...prev, selectedValues: next};
    });
  };

  const handleAddValueStep = (log: ValueStepLog) => {
    setState((prev) => ({
      ...prev,
      valueSteps: [...prev.valueSteps, log],
    }));
  };

  const handleSavePatternReport = (report: PatternReport) => {
    setState((prev) => ({
      ...prev,
      patternReport: report,
    }));
  };

  const handleAddSusSubmission = (sub: SusSubmission) => {
    setState((prev) => ({
      ...prev,
      susSubmissions: [...prev.susSubmissions, sub],
    }));
  };

  const handleAddScaleSubmission = (sub: SymptomScaleSubmission) => {
    setState((prev) => ({
      ...prev,
      scaleSubmissions: [...prev.scaleSubmissions, sub],
    }));
  };

  const handleAddBenchmarkResult = (summary: BenchmarkSummary) => {
    setState((prev) => ({
      ...prev,
      benchmarkHistory: [...prev.benchmarkHistory, summary],
    }));
  };

  const handleUpdateSafetyPlan = (next: SafetyPlan) => {
    setState((prev) => ({...prev, safetyPlan: next}));
  };

  const handleUpdateReminders = (next: ReminderSettings) => {
    setState((prev) => ({...prev, reminders: next}));
  };

  const handleUpdatePreferences = (next: AppPreferences) => {
    setState((prev) => ({...prev, preferences: next}));
  };

  const handleUpdateResearchConfig = (next: ResearchConfig) => {
    setState((prev) => ({...prev, researchConfig: next}));
  };

  const handleRegenerateCode = () => {
    setState((prev) => ({
      ...prev,
      participantCode: generateParticipantCode(),
    }));
  };

  const handleClearAllData = () => {
    if (demoMode) {
      handleResetDemoData();
      return;
    }
    disablePinLock();
    setPinMeta(null);
    setUnlockedPin(null);
    const fresh = clearAllUyanikData();
    setState(fresh);
  };

  const appMode = state.preferences.appMode;

  const handleSwitchAppMode = (mode: AppMode) => {
    setState((prev) => ({
      ...prev,
      preferences: {...prev.preferences, appMode: mode},
    }));
    if (mode === 'simple') {
      setSelectedSimpleIntent(null);
      setActiveTab('home');
    }
  };

  const handleSelectSimpleIntent = (intent: SimpleIntentOption) => {
    setSelectedSimpleIntent(intent.id);
    setActiveTab(intent.targetTab);
  };

  const handleUnlockApkTab = () => {
    setApkUnlocked(true);
    try {
      window.localStorage.setItem(APK_UNLOCK_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    setActiveTab('apk');
  };

  const handleLockApkTab = () => {
    setApkUnlocked(false);
    try {
      window.localStorage.removeItem(APK_UNLOCK_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (activeTab === 'apk') {
      setActiveTab('settings');
    }
  };

  const visibleTabs = useMemo(() => {
    if (appMode === 'detailed') {
      return apkUnlocked ? TABS : TABS.filter((t) => t.id !== 'apk');
    }
    const matched = SIMPLE_INTENT_OPTIONS.find(
      (opt) => opt.id === selectedSimpleIntent,
    );
    const baseIds: TabId[] = matched
      ? matched.tabSet
      : ['home', 'coping', 'journal', 'settings'];
    const allowedIds: TabId[] = apkUnlocked
      ? [...baseIds, 'apk']
      : baseIds;
    return allowedIds
      .map((id) => TABS.find((t) => t.id === id))
      .filter((t): t is (typeof TABS)[number] => Boolean(t))
      .map((t) =>
        t.id === 'home' ? {...t, label: 'Ne Yapalım?'} : t,
      );
  }, [appMode, selectedSimpleIntent, apkUnlocked]);

  const fontScaleClass =
    state.preferences.fontScale === 'sm'
      ? 'text-[13px]'
      : state.preferences.fontScale === 'lg'
        ? 'text-[17px]'
        : 'text-[15px]';

  return (
    <>
      <div className={`no-print ${fontScaleClass}`}>
        <CosmicBackdrop>
          {isLocked ? (
            <LockScreen
              hasBiometric={Boolean(pinMeta?.biometricCredentialId)}
              onUnlockWithPin={handleUnlockWithPin}
              onUnlockWithBiometric={handleUnlockWithBiometric}
            />
          ) : (
            <>
              {/* Compact Header */}
              <header className="relative z-10 px-4 pt-3 pb-2.5 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UyanikEyeMark className="w-10 h-8 text-white shrink-0" />
                    <div className="min-w-0">
                      <h1 className="text-xl font-extrabold tracking-tight text-white leading-none">
                        UYANIK
                      </h1>
                      <p className="text-[11px] text-violet-200/85 truncate mt-0.5">
                        OKB Öz-Farkındalık ve Destek Asistanı
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCrisisState({open: true})}
                    aria-label="Yalnız Değilsin ve Kriz Desteği"
                    title="Kriz ve Profesyonel Destek"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
                  >
                    <ShieldAlert className="w-5 h-5" />
                  </button>
                </div>

                {demoMode && (
                  <div className="mt-2 rounded-xl bg-amber-500/20 border border-amber-300/35 px-3 py-1.5 text-[11px] text-amber-100 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Presentation className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        Jüri Demo Modu Aktif (İzole Örnek Veri)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleDemoMode(false)}
                      className="font-semibold underline shrink-0"
                    >
                      Gerçek Veriye Dön
                    </button>
                  </div>
                )}

                {!isOnline && (
                  <div className="mt-2 rounded-xl bg-amber-500/20 border border-amber-300/30 px-3 py-1.5 text-[11px] text-amber-100 flex items-center gap-2">
                    <WifiOff className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Çevrimdışı mod: Yerel günlük, Türkçe kalıp işaretleyici ve
                      egzersizler aktif.
                    </span>
                  </div>
                )}

                {reminderBanner && (
                  <div className="mt-2 rounded-xl bg-white/15 border border-white/20 px-3 py-2 text-[11px] text-white flex items-center justify-between gap-2">
                    <span>{reminderBanner}</span>
                    <button
                      type="button"
                      onClick={() => setReminderBanner(null)}
                      className="font-semibold underline shrink-0"
                    >
                      Tamam
                    </button>
                  </div>
                )}
              </header>

              {/* Scrollable Main Content */}
              <main className="relative z-10 flex-1 overflow-y-auto uyanik-scroll px-4 pt-1">
                {/* Basit Mod / Detaylı Mod Segmented Switcher */}
                <div
                  role="tablist"
                  aria-label="Uygulama kullanım modu"
                  className="mb-3 rounded-2xl bg-white/12 backdrop-blur-md border border-white/15 p-1 grid grid-cols-2 gap-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={appMode === 'simple'}
                    onClick={() => handleSwitchAppMode('simple')}
                    className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      appMode === 'simple'
                        ? 'bg-white text-[#241152] shadow-sm'
                        : 'text-violet-100/85 hover:text-white'
                    }`}
                  >
                    Basit Mod
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={appMode === 'detailed'}
                    onClick={() => handleSwitchAppMode('detailed')}
                    className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      appMode === 'detailed'
                        ? 'bg-white text-[#241152] shadow-sm'
                        : 'text-violet-100/85 hover:text-white'
                    }`}
                  >
                    Detaylı Mod
                  </button>
                </div>

                {activeTab === 'home' && appMode === 'simple' && (
                  <SimpleModeHub
                    participantCode={effectiveParticipantCode}
                    currentStreak={streaks.currentStreak}
                    todayEntryCount={todayEntryCount}
                    softDailyLimit={state.preferences.softDailyLimit}
                    anxietyLevel={anxietyLevel}
                    selectedIntent={selectedSimpleIntent}
                    onChangeAnxiety={setAnxietyLevel}
                    onSaveEntry={handleSaveEntry}
                    onSelectIntent={handleSelectSimpleIntent}
                    onOpenTool={(tool) => setActiveTool(tool)}
                    onOpenValues={() => {
                      setSelectedSimpleIntent('view_progress');
                      setActiveTab('progress');
                    }}
                    onTriggerCrisis={(reason, isSelfHarmUrgent, tier) =>
                      setCrisisState({open: true, reason, isSelfHarmUrgent, tier})
                    }
                    onSwitchToDetailed={() => handleSwitchAppMode('detailed')}
                  />
                )}

                {activeTab === 'home' && appMode === 'detailed' && (
                  <HomeTab
                    participantCode={effectiveParticipantCode}
                    currentStreak={streaks.currentStreak}
                    loggedToday={streaks.loggedToday}
                    todayEntryCount={todayEntryCount}
                    softDailyLimit={state.preferences.softDailyLimit}
                    anxietyLevel={anxietyLevel}
                    onChangeAnxiety={setAnxietyLevel}
                    onSaveEntry={handleSaveEntry}
                    onOpenTool={(tool) => setActiveTool(tool)}
                    onOpenValues={() => setActiveTab('progress')}
                    onTriggerCrisis={(reason, isSelfHarmUrgent, tier) =>
                      setCrisisState({open: true, reason, isSelfHarmUrgent, tier})
                    }
                  />
                )}

                {activeTab === 'journal' && (
                  <JournalTab
                    participantCode={effectiveParticipantCode}
                    entries={state.entries}
                    todayEntryCount={todayEntryCount}
                    softDailyLimit={state.preferences.softDailyLimit}
                    anxietyLevel={anxietyLevel}
                    onChangeAnxiety={setAnxietyLevel}
                    onSaveEntry={handleSaveEntry}
                    onDeleteEntry={handleDeleteEntry}
                    onOpenTool={(tool) => setActiveTool(tool)}
                    onTriggerCrisis={(reason, isSelfHarmUrgent, tier) =>
                      setCrisisState({open: true, reason, isSelfHarmUrgent, tier})
                    }
                  />
                )}

                {activeTab === 'obsessions' && (
                  <ObsessionsTab
                    items={state.obsessionItems}
                    logs={state.obsessionLogs}
                    onAddItem={handleAddObsessionItem}
                    onDeleteItem={handleDeleteObsessionItem}
                    onAddLog={handleAddObsessionLog}
                    onOpenTool={(tool) => setActiveTool(tool)}
                    onTriggerCrisis={(reason, isSelfHarmUrgent, tier) =>
                      setCrisisState({open: true, reason, isSelfHarmUrgent, tier})
                    }
                  />
                )}

                {activeTab === 'coping' && (
                  <CopingTab
                    sessions={state.sessions}
                    onOpenTool={(tool) => setActiveTool(tool)}
                  />
                )}

                {activeTab === 'calendar' && (
                  <CalendarTab
                    entries={state.entries}
                    sessions={state.sessions}
                    currentStreak={streaks.currentStreak}
                    longestStreak={streaks.longestStreak}
                    onDeleteEntry={handleDeleteEntry}
                  />
                )}

                {activeTab === 'stats' && (
                  <StatsTab
                    state={state}
                    onAddSusSubmission={handleAddSusSubmission}
                    onAddScaleSubmission={handleAddScaleSubmission}
                    onAddBenchmarkResult={handleAddBenchmarkResult}
                    onOpenTherapistPdf={() => setShowTherapistPdf(true)}
                  />
                )}

                {activeTab === 'trends' && (
                  <TrendsTab
                    entries={state.entries}
                    patternReport={state.patternReport}
                    riskHourAlertsEnabled={state.preferences.riskHourAlertsEnabled}
                    onToggleRiskHourAlerts={() =>
                      handleUpdatePreferences({
                        ...state.preferences,
                        riskHourAlertsEnabled:
                          !state.preferences.riskHourAlertsEnabled,
                      })
                    }
                    onSavePatternReport={handleSavePatternReport}
                  />
                )}

                {activeTab === 'progress' && (
                  <ProgressTab
                    entries={state.entries}
                    sessions={state.sessions}
                    currentStreak={streaks.currentStreak}
                    longestStreak={streaks.longestStreak}
                    activeDateKeys={streaks.activeDateKeys}
                    selectedValues={state.selectedValues}
                    valueSteps={state.valueSteps}
                    onToggleValue={handleToggleValue}
                    onAddValueStep={handleAddValueStep}
                  />
                )}

                {activeTab === 'resources' && (
                  <ResourcesTab
                    safetyPlan={state.safetyPlan}
                    onUpdateSafetyPlan={handleUpdateSafetyPlan}
                    onOpenScope={() => setShowScopeModal(true)}
                    onOpenCrisis={() => setCrisisState({open: true})}
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsTab
                    state={state}
                    demoMode={demoMode}
                    pinEnabled={Boolean(pinMeta?.enabled)}
                    biometricEnabled={Boolean(pinMeta?.biometricCredentialId)}
                    biometricSupported={isWebAuthnAvailable()}
                    onToggleDemoMode={handleToggleDemoMode}
                    onResetDemoData={handleResetDemoData}
                    onEnablePin={handleEnablePin}
                    onDisablePin={handleDisablePin}
                    onRegisterBiometric={handleRegisterBiometric}
                    onUpdateReminders={handleUpdateReminders}
                    onUpdatePreferences={handleUpdatePreferences}
                    onUpdateResearchConfig={handleUpdateResearchConfig}
                    onOpenScope={() => setShowScopeModal(true)}
                    onOpenTherapistPdf={() => setShowTherapistPdf(true)}
                    onRegenerateCode={handleRegenerateCode}
                    onClearAllData={handleClearAllData}
                    apkUnlocked={apkUnlocked}
                    onUnlockApkTab={handleUnlockApkTab}
                    onOpenApkTab={() => setActiveTab('apk')}
                    onLockApkTab={handleLockApkTab}
                  />
                )}

                {activeTab === 'apk' && apkUnlocked && (
                  <ApkTab onLockApkTab={handleLockApkTab} />
                )}
              </main>

              {/* Contextual Bottom Navigation Bar */}
              <nav
                aria-label="Ana uygulama sekmeleri"
                className="relative z-20 shrink-0 bg-[#3B2573]/95 backdrop-blur-md border-t border-white/12 pb-[env(safe-area-inset-bottom)]"
              >
                <div
                  className={
                    appMode === 'simple'
                      ? 'flex items-stretch justify-around'
                      : 'flex items-stretch overflow-x-auto uyanik-scroll'
                  }
                >
                  {visibleTabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative h-16 px-2 flex flex-col items-center justify-center transition-colors ${
                          appMode === 'simple'
                            ? 'flex-1 min-w-0'
                            : 'min-w-[68px] shrink-0'
                        } ${
                          active
                            ? 'text-white'
                            : 'text-violet-200/70 hover:text-violet-100'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 inset-x-1 h-[3px] bg-amber-400 rounded-b-sm"
                          />
                        )}
                        <Icon className="w-5 h-5" />
                        <span
                          className={`text-[10px] mt-1 tracking-tight whitespace-nowrap truncate max-w-full ${
                            active ? 'font-bold' : 'font-medium'
                          }`}
                        >
                          {tab.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>

              {/* Coping Micro-Routine Sheet */}
              <CopingSheet
                tool={activeTool}
                initialAnxiety={anxietyLevel}
                sessions={state.sessions}
                voiceGuideEnabled={state.preferences.voiceGuideEnabled}
                onToggleVoiceGuide={() =>
                  handleUpdatePreferences({
                    ...state.preferences,
                    voiceGuideEnabled: !state.preferences.voiceGuideEnabled,
                  })
                }
                onClose={() => setActiveTool(null)}
                onCompleteSession={handleCompleteSession}
                onTriggerCrisis={(reason, isSelfHarmUrgent, tier) =>
                  setCrisisState({open: true, reason, isSelfHarmUrgent, tier})
                }
              />

              {/* KVKK, Voluntary Consent & Scope Screen */}
              <DisclaimerModal
                open={!state.acceptedDisclaimer || showScopeModal}
                isFirstRun={!state.acceptedDisclaimer}
                participantCode={effectiveParticipantCode}
                initialAgeGroup={state.consentRecord.ageGroup}
                onAccept={handleAcceptDisclaimer}
                onClose={() => setShowScopeModal(false)}
              />

              {/* Comprehensive Crisis & Support Referral Screen */}
              <CrisisSupportScreen
                open={crisisState.open}
                tier={
                  crisisState.tier ??
                  (crisisState.isSelfHarmUrgent ? 'self_harm' : undefined)
                }
                reason={crisisState.reason}
                anxietyLevel={anxietyLevel}
                ageGroup={state.consentRecord.ageGroup}
                safetyPlan={state.safetyPlan}
                onUpdateSafetyPlan={handleUpdateSafetyPlan}
                onClose={() => setCrisisState({open: false})}
                onOpenTool={(tool) => setActiveTool(tool)}
                onOpenTherapistPdf={() => setShowTherapistPdf(true)}
              />
            </>
          )}
        </CosmicBackdrop>
      </div>

      {/* Printable 1-Page Therapist Summary PDF */}
      <TherapistReportModal
        open={showTherapistPdf}
        state={state}
        onClose={() => setShowTherapistPdf(false)}
      />
    </>
  );
}

import React, {useState} from 'react';
import {
  Bell,
  CalendarPlus,
  Download,
  FileSpreadsheet,
  Fingerprint,
  FlaskConical,
  KeyRound,
  Lock,
  Moon,
  Presentation,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  Type as TypeIcon,
  Volume2,
  Wifi,
} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import type {
  AppPreferences,
  FontScale,
  ReminderSettings,
  ResearchConfig,
  UyanikState,
} from '../types/uyanik';
import {
  computeStudyDays,
  exportAnonymizedCsv,
  exportAnonymizedJson,
  formatResearchParticipantCode,
  triggerDownload,
} from '../utils/storage';

interface SettingsTabProps {
  state: UyanikState;
  demoMode: boolean;
  pinEnabled: boolean;
  biometricEnabled: boolean;
  biometricSupported: boolean;
  onToggleDemoMode: (active: boolean) => void;
  onResetDemoData: () => void;
  onEnablePin: (pin: string) => Promise<void>;
  onDisablePin: () => void;
  onRegisterBiometric: () => Promise<boolean>;
  onUpdateReminders: (next: ReminderSettings) => void;
  onUpdatePreferences: (next: AppPreferences) => void;
  onUpdateResearchConfig: (next: ResearchConfig) => void;
  onOpenScope: () => void;
  onOpenTherapistPdf: () => void;
  onRegenerateCode: () => void;
  onClearAllData: () => void;
  apkUnlocked: boolean;
  onUnlockApkTab: () => void;
  onOpenApkTab: () => void;
  onLockApkTab: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  state,
  demoMode,
  pinEnabled,
  biometricEnabled,
  biometricSupported,
  onToggleDemoMode,
  onResetDemoData,
  onEnablePin,
  onDisablePin,
  onRegisterBiometric,
  onUpdateReminders,
  onUpdatePreferences,
  onUpdateResearchConfig,
  onOpenScope,
  onOpenTherapistPdf,
  onRegenerateCode,
  onClearAllData,
  apkUnlocked,
  onUnlockApkTab,
  onOpenApkTab,
  onLockApkTab,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [confirmClear, setConfirmClear] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // PIN UI state
  const [pinInput, setPinInput] = useState('');
  const [pinStatusMsg, setPinStatusMsg] = useState<string | null>(null);

  // Reminder UI state
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);

  // Developer / APK unlock code state
  const [apkCodeInput, setApkCodeInput] = useState('');
  const [apkCodeMsg, setApkCodeMsg] = useState<string | null>(null);

  const handleSubmitApkCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = apkCodeInput.trim().toLowerCase();
    if (cleaned === 'tubitak3784') {
      setApkCodeInput('');
      setApkCodeMsg('APK sekmesi açıldı.');
      onUnlockApkTab();
    } else {
      setApkCodeMsg('Geçersiz erişim kodu.');
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.length < 4) {
      setPinStatusMsg('PIN en az 4 rakamdan oluşmalıdır.');
      return;
    }
    await onEnablePin(pinInput);
    setPinInput('');
    setPinStatusMsg('PIN kilidi ve AES-GCM şifreli yerel saklama etkinleştirildi.');
  };

  const handleEnableBiometric = async () => {
    const ok = await onRegisterBiometric();
    setPinStatusMsg(
      ok
        ? 'Biyometrik kilit açma tanımlandı.'
        : 'Bu tarayıcıda biyometrik doğrulama başlatılamadı.',
    );
  };

  const handleToggleReminder = async () => {
    const nextEnabled = !state.reminders.enabled;
    if (
      nextEnabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore permission failure
      }
    }
    onUpdateReminders({...state.reminders, enabled: nextEnabled});
    setReminderMsg(
      nextEnabled
        ? 'Günlük hatırlatıcılar etkinleştirildi.'
        : 'Hatırlatıcılar duraklatıldı.',
    );
  };

  const handleTestNotification = async () => {
    if (typeof Notification === 'undefined') {
      setReminderMsg(
        'Tarayıcı bildirimleri desteklenmiyor; aşağıdaki .ics takvim dosyasını kullanabilirsiniz.',
      );
      return;
    }
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setReminderMsg('Bildirim izni verilmedi. Tarayıcı ayarlarından açabilirsiniz.');
        return;
      }
    }
    new Notification('Uyanık · Nazik Hatırlatma', {
      body: 'Kısa bir öz-farkındalık kaydı veya nefes molası için kendinize 2 dakika ayırabilirsiniz.',
      icon: '/pwa-192x192.png',
    });
    setReminderMsg('Test bildirimi gönderildi.');
  };

  const handleDownloadIcs = () => {
    const [jh, jm] = (state.reminders.journalTime || '20:30').split(':');
    const now = new Date();
    const dtStart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}${String(now.getDate()).padStart(2, '0')}T${jh.padStart(2, '0')}${jm.padStart(
      2,
      '0',
    )}00`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Uyanik//OKB Oz-Farkindalik//TR',
      'BEGIN:VEVENT',
      `UID:uyanik-daily-${Date.now()}@uyanik.app`,
      `DTSTART:${dtStart}`,
      'RRULE:FREQ=DAILY',
      'SUMMARY:Uyanik · Gunluk Oz-Farkindalik Kaydi',
      'DESCRIPTION:Zorlayici dusunce veya bas etme molanizi kaydetmek icin nazik hatirlatma.',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    triggerDownload('uyanik-hatirlatici.ics', ics, 'text/calendar;charset=utf-8');
  };

  const studyDays = computeStudyDays(state.researchConfig.studyStartDateKey);

  return (
    <div className="space-y-4 pb-3">
      {/* Jüri İçin Demo Modu (İzole Alan) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <Presentation className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Jüri İçin Demo Modu
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                3–4 haftalık örnek veriyi gerçek kayıtlarınıza dokunmadan ayrı
                bir alanda gösterir
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleDemoMode(!demoMode)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold shrink-0 ${
              demoMode
                ? 'bg-amber-600 text-white'
                : 'bg-[#4D22B3] text-white'
            }`}
          >
            {demoMode ? 'Gerçek Veriye Dön' : 'Demo Yükle'}
          </button>
        </div>
        {demoMode && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 flex items-center justify-between gap-2">
            <p className="text-[11px] text-amber-900 dark:text-amber-100 leading-snug">
              <strong>İzole Demo Aktif:</strong> Değişiklikler gerçek kullanıcı
              verilerinizi etkilemez.
            </p>
            <button
              type="button"
              onClick={onResetDemoData}
              className="min-h-[36px] px-2.5 rounded-xl bg-white dark:bg-[#1E133B] border border-amber-300 dark:border-amber-700 text-[11px] font-semibold flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Örneği Yenile</span>
            </button>
          </div>
        )}
      </div>

      {/* Araştırma Modu ve Katılımcı Kodu (P01, P02...) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <FlaskConical className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Araştırma Modu &amp; Katılımcı Kodu
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ad-soyad almadan standart kod (<span className="font-mono">P01</span>,{' '}
                <span className="font-mono">P02</span>) ve çalışma günü tutar
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateResearchConfig({
                ...state.researchConfig,
                enabled: !state.researchConfig.enabled,
              })
            }
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold shrink-0 ${
              state.researchConfig.enabled
                ? 'bg-[#4D22B3] text-white'
                : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-300'
            }`}
          >
            {state.researchConfig.enabled ? 'Aktif' : 'Kapalı'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {state.researchConfig.enabled
                ? 'Standart Katılımcı Kodu'
                : 'Rastgele Cihaz Kodu'}
            </p>
            <p className="font-mono font-bold text-sm text-[#4D22B3] dark:text-violet-300">
              {state.researchConfig.enabled
                ? formatResearchParticipantCode(
                    state.researchConfig.participantNumber,
                  )
                : state.participantCode}{' '}
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                · Gün {studyDays} · {state.researchConfig.appVersion}
              </span>
            </p>
          </div>
          {state.researchConfig.enabled ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateResearchConfig({
                    ...state.researchConfig,
                    participantNumber: Math.max(
                      1,
                      state.researchConfig.participantNumber - 1,
                    ),
                  })
                }
                aria-label="Önceki katılımcı numarası"
                className="min-h-[38px] min-w-[38px] rounded-xl bg-white dark:bg-[#1E133B] border border-[#E6E0F4] dark:border-white/10 font-mono font-bold text-sm"
              >
                -
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateResearchConfig({
                    ...state.researchConfig,
                    participantNumber: Math.min(
                      999,
                      state.researchConfig.participantNumber + 1,
                    ),
                  })
                }
                aria-label="Sonraki katılımcı numarası"
                className="min-h-[38px] min-w-[38px] rounded-xl bg-white dark:bg-[#1E133B] border border-[#E6E0F4] dark:border-white/10 font-mono font-bold text-sm"
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onRegenerateCode}
              className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1E133B] border border-[#E6E0F4] dark:border-white/10 text-xs font-semibold flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Yenile</span>
            </button>
          )}
        </div>
      </div>

      {/* Günlük Kayıt Yumuşak Sınırı */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Günlük Kayıt Yumuşak Sınırı
            </h3>
          </div>
          <span className="font-mono font-bold text-xs text-[#4D22B3] dark:text-violet-300">
            {state.preferences.softDailyLimit} kayıt / gün
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Kayıt tutmanın zorlantıya dönüşmesini önlemek için seçilen sayıdan
          sonra nazik mola uyarısı gösterilir.
        </p>
        <div className="grid grid-cols-5 gap-1.5">
          {[2, 3, 4, 5, 6].map((lim) => (
            <button
              key={lim}
              type="button"
              onClick={() =>
                onUpdatePreferences({
                  ...state.preferences,
                  softDailyLimit: lim,
                })
              }
              className={`min-h-[38px] rounded-xl font-mono text-xs font-bold ${
                state.preferences.softDailyLimit === lim
                  ? 'bg-[#4D22B3] text-white'
                  : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
              }`}
            >
              {lim}
            </button>
          ))}
        </div>
      </div>

      {/* PIN & Encrypted Storage */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
            <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              PIN Kilidi ve Şifreli Saklama
            </h2>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {pinEnabled ? 'AES-GCM Aktif' : 'Kapalı'}
          </span>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          PIN kilidi açıldığında tüm hassas düşünce kayıtlarınız cihazda
          AES-GCM ile şifrelenerek saklanır.
        </p>

        {!pinEnabled ? (
          <form onSubmit={handleSetPin} className="flex gap-2">
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="4-8 haneli PIN"
              className="flex-1 min-h-[42px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs font-mono"
            />
            <button
              type="submit"
              className="min-h-[42px] px-3.5 rounded-xl bg-[#4D22B3] text-white text-xs font-semibold shrink-0"
            >
              Kilidi Aç
            </button>
          </form>
        ) : (
          <div className="space-y-2">
            {biometricSupported && !biometricEnabled && (
              <button
                type="button"
                onClick={handleEnableBiometric}
                className="w-full min-h-[42px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Fingerprint className="w-4 h-4" />
                <span>Biyometrik Kilit Açma Ekle</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onDisablePin();
                setPinStatusMsg('PIN kilidi kapatıldı.');
              }}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold"
            >
              PIN Kilidini Kaldır
            </button>
          </div>
        )}

        {pinStatusMsg && (
          <p className="text-[11px] text-[#4D22B3] dark:text-violet-300 font-medium">
            {pinStatusMsg}
          </p>
        )}
      </div>

      {/* Accessibility: Usage Mode, Font Size, Dark Mode, Voice Guide */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          Erişilebilirlik ve Görünüm
        </h3>

        <div className="space-y-1.5">
          <span className="text-xs font-medium">Kullanım Modu</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences({
                  ...state.preferences,
                  appMode: 'simple',
                })
              }
              className={`min-h-[38px] rounded-xl text-xs font-semibold ${
                state.preferences.appMode === 'simple'
                  ? 'bg-[#4D22B3] text-white'
                  : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
              }`}
            >
              Basit Mod (Rehberli)
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdatePreferences({
                  ...state.preferences,
                  appMode: 'detailed',
                })
              }
              className={`min-h-[38px] rounded-xl text-xs font-semibold ${
                state.preferences.appMode === 'detailed'
                  ? 'bg-[#4D22B3] text-white'
                  : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
              }`}
            >
              Detaylı Mod (Tam)
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            {state.preferences.darkMode ? (
              <Moon className="w-4 h-4 text-violet-300" />
            ) : (
              <Sun className="w-4 h-4 text-[#4D22B3]" />
            )}
            <span className="font-medium">Koyu Kart Modu</span>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({
                ...state.preferences,
                darkMode: !state.preferences.darkMode,
              })
            }
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold ${
              state.preferences.darkMode
                ? 'bg-[#4D22B3] text-white'
                : 'bg-[#F5F3FA] text-slate-700'
            }`}
          >
            {state.preferences.darkMode ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <Volume2 className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
            <span className="font-medium">Nefes Sesli Rehberi</span>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({
                ...state.preferences,
                voiceGuideEnabled: !state.preferences.voiceGuideEnabled,
              })
            }
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold ${
              state.preferences.voiceGuideEnabled
                ? 'bg-[#4D22B3] text-white'
                : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-300'
            }`}
          >
            {state.preferences.voiceGuideEnabled ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium">
            <TypeIcon className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
            <span>Yazı Boyutu</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {id: 'sm', label: 'Küçük'},
                {id: 'md', label: 'Normal'},
                {id: 'lg', label: 'Büyük'},
              ] as {id: FontScale; label: string}[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onUpdatePreferences({
                    ...state.preferences,
                    fontScale: opt.id,
                  })
                }
                className={`min-h-[38px] rounded-xl text-xs font-semibold ${
                  state.preferences.fontScale === opt.id
                    ? 'bg-[#4D22B3] text-white'
                    : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Gentle Reminder Notifications */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Hatırlatıcı Bildirimleri
            </h3>
          </div>
          <button
            type="button"
            onClick={handleToggleReminder}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold ${
              state.reminders.enabled
                ? 'bg-[#4D22B3] text-white'
                : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-300'
            }`}
          >
            {state.reminders.enabled ? 'Aktif' : 'Kapalı'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Günlük Kayıt Saati
            </span>
            <input
              type="time"
              value={state.reminders.journalTime}
              onChange={(e) =>
                onUpdateReminders({
                  ...state.reminders,
                  journalTime: e.target.value,
                })
              }
              className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Mola / Nefes Saati
            </span>
            <input
              type="time"
              value={state.reminders.copingTime}
              onChange={(e) =>
                onUpdateReminders({
                  ...state.reminders,
                  copingTime: e.target.value,
                })
              }
              className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleTestNotification}
            className="min-h-[40px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold"
          >
            Test Bildirimi
          </button>
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="min-h-[40px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Takvime Ekle (.ics)</span>
          </button>
        </div>

        {reminderMsg && (
          <p className="text-[11px] text-[#4D22B3] dark:text-violet-300">
            {reminderMsg}
          </p>
        )}
      </div>

      {/* Privacy Code, Therapist PDF & Data Export */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Anonim Katılımcı Kodu
            </p>
            <p className="font-mono font-bold text-sm text-[#4D22B3] dark:text-violet-300">
              {state.participantCode}
            </p>
          </div>
          <button
            type="button"
            onClick={onRegenerateCode}
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1E133B] border border-[#E6E0F4] dark:border-white/10 text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Yenile</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenTherapistPdf}
          className="w-full min-h-[44px] rounded-2xl bg-[#4D22B3] text-white font-semibold text-xs flex items-center justify-center gap-1.5"
        >
          <Printer className="w-4 h-4" />
          <span>Terapist İçin Özet Rapor (PDF)</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => exportAnonymizedCsv(state)}
            className="min-h-[44px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#241152] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV İndir</span>
          </button>
          <button
            type="button"
            onClick={() => exportAnonymizedJson(state)}
            className="min-h-[44px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#241152] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>JSON İndir</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenScope}
          className="w-full min-h-[42px] rounded-2xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
          <span>Etik Kapsam ve Sınır Metni</span>
        </button>
      </div>

      {/* Offline & PWA Status */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 font-semibold">
            <Wifi className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
            Çevrimdışı Hazırlık
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isOnline ? 'Çevrimiçi · Önbellek Aktif' : 'Çevrimdışı Mod'}
          </span>
        </div>

        {!isInstalled && (isInstallable || isIOS) && (
          <>
            {isInstallable && (
              <button
                type="button"
                onClick={install}
                className="w-full min-h-[44px] rounded-2xl bg-[#4D22B3] text-white font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Telefon Ana Ekranına Yükle (PWA)</span>
              </button>
            )}
            {isIOS && !isInstallable && (
              <>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide((v) => !v)}
                  className="w-full min-h-[44px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 font-semibold text-xs"
                >
                  iPhone / iPad Kurulum Adımları
                </button>
                {showIOSGuide && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-[#FAF8FE] dark:bg-[#2A1B54] rounded-xl p-3 leading-relaxed">
                    1. Safari alt çubuğundaki <strong>Paylaş</strong> simgesine
                    dokunun.
                    <br />
                    2. <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Developer / APK Tab Unlock Code */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Geliştirici / APK Erişim Kodu
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {apkUnlocked ? 'Açık' : 'Kilitli'}
          </span>
        </div>

        {!apkUnlocked ? (
          <form onSubmit={handleSubmitApkCode} className="flex gap-2">
            <input
              type="password"
              value={apkCodeInput}
              onChange={(e) => setApkCodeInput(e.target.value)}
              placeholder="Erişim kodunu girin"
              autoComplete="off"
              className="flex-1 min-h-[42px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs font-mono"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[#4D22B3] hover:bg-[#3F1998] text-white text-xs font-semibold shrink-0"
            >
              Aç
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenApkTab}
              className="min-h-[42px] rounded-xl bg-[#4D22B3] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Smartphone className="w-4 h-4" />
              <span>APK Sekmesini Aç</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onLockApkTab();
                setApkCodeMsg('APK sekmesi kilitlendi.');
              }}
              className="min-h-[42px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sekmeyi Kilitle</span>
            </button>
          </div>
        )}

        {apkCodeMsg && (
          <p className="text-[11px] text-[#4D22B3] dark:text-violet-300 font-medium">
            {apkCodeMsg}
          </p>
        )}
      </div>

      {/* Permanent Local Wipe */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          Veri Temizleme
        </h3>
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full min-h-[44px] rounded-2xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Cihazdaki Tüm Verileri Kalıcı Sil</span>
          </button>
        ) : (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 space-y-2">
            <p className="text-xs text-rose-900 dark:text-rose-100">
              Tüm günlük kayıtları, oturum ölçümleri, ölçek ve SUS puanları
              silinecektir. Emin misiniz?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] rounded-xl bg-white dark:bg-[#1E133B] text-xs font-semibold border border-slate-200 dark:border-white/10"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                Sil
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import type {
  ActionTaken,
  CopingSession,
  JournalEntry,
  SafetyPlan,
  SusSubmission,
  SymptomScaleSubmission,
  UyanikState,
  ValueCategory,
} from '../types/uyanik';

const STORAGE_KEY = 'uyanik_app_state_v1';
export const APP_VERSION = 'v2.4-tubitak';
export const DEFAULT_SOFT_DAILY_LIMIT = 4;

export const VALUE_META: Record<
  ValueCategory,
  {label: string; suggestions: string[]}
> = {
  aile: {
    label: 'Aile',
    suggestions: [
      'Yakınımla güvence istemeden 5 dakika sohbet ettim',
      'Evde ortak bir işe gönüllü yardım ettim',
    ],
  },
  okul_is: {
    label: 'Okul / İş',
    suggestions: [
      'Zorlantıyı erteleyip 15 dakika kesintisiz ders/iş yaptım',
      'Tekrar kontrol etmeden ödevimi/dosyamı teslim ettim',
    ],
  },
  arkadas: {
    label: 'Arkadaş',
    suggestions: [
      'Arkadaşıma kısa bir hal hatır mesajı gönderdim',
      'Kaçındığım bir sosyal davete katıldım',
    ],
  },
  hobi: {
    label: 'Hobi',
    suggestions: [
      '10 sayfa kitap okudum veya sevdiğim bir müziği dinledim',
      '15 dakika çizim, yürüyüş veya spor yaptım',
    ],
  },
  saglik: {
    label: 'Sağlık / Öz-Bakım',
    suggestions: [
      'Bir bardak su içip açık havada kısa bir yürüyüş yaptım',
      'Ekranı bırakıp düzenli uyku saatime uydum',
    ],
  },
};

export const ACTION_LABELS: Record<ActionTaken, string> = {
  delayed: 'Erteledim',
  resisted: 'Direnç Gösterdim',
  observing: 'Gözlemliyorum',
  reassurance_sought: 'Güvence aradım',
  avoided: 'Kaçındım',
  mental_ritual: 'Zihinsel ritüel yaptım',
  performed: 'Fiziksel ritüeli yaptım',
};

export const DEFAULT_SAFETY_PLAN: SafetyPlan = {
  contacts: [],
  personalSteps: [
    '5 derin nefes alıp bulunduğum odadaki 5 nesneyi adlandırıyorum.',
    'Zorlantıyı gerçekleştirmeden önce 5 dakika erteleme sayacı açıyorum.',
    'Güvendiğim bir kişiye mesaj atıyor veya sesli arıyorum.',
  ],
  safeEnvironmentNote:
    'Tek başıma kaldığım odayı havalandırıp açık bir alana geçiyorum.',
};

export function formatResearchParticipantCode(num: number): string {
  const safe = Math.max(1, Math.min(999, Math.round(num || 1)));
  return `P${String(safe).padStart(2, '0')}`;
}

export function createDefaultState(): UyanikState {
  const todayKey = toDateKey(new Date());
  return {
    acceptedDisclaimer: false,
    consentRecord: {
      accepted: false,
      ageGroup: 'adult',
    },
    researchConfig: {
      enabled: false,
      participantNumber: 1,
      appVersion: APP_VERSION,
      studyStartDateKey: todayKey,
    },
    participantCode: generateParticipantCode(),
    entries: [],
    sessions: [],
    obsessionItems: [
      {
        id: 'obs_def_1',
        title: 'Kapı / ocak kontrol şüphesi',
        category: 'Kontrol',
        hasMentalRitual: false,
        hasAvoidance: false,
        createdAt: Date.now(),
      },
      {
        id: 'obs_def_2',
        title: 'Temizlik ve bulaşma kaygısı',
        category: 'Bulaşma',
        hasMentalRitual: false,
        hasAvoidance: true,
        createdAt: Date.now(),
      },
    ],
    obsessionLogs: [],
    selectedValues: ['aile', 'okul_is', 'arkadas', 'hobi'],
    valueSteps: [],
    susSubmissions: [],
    scaleSubmissions: [],
    patternReport: null,
    safetyPlan: DEFAULT_SAFETY_PLAN,
    reminders: {
      enabled: false,
      journalTime: '20:30',
      copingTime: '14:00',
    },
    preferences: {
      appMode: 'simple',
      darkMode: false,
      fontScale: 'md',
      voiceGuideEnabled: true,
      softDailyLimit: DEFAULT_SOFT_DAILY_LIMIT,
    },
    benchmarkHistory: [],
  };
}

export function normalizeUyanikState(
  parsed: Partial<UyanikState> | null | undefined,
): UyanikState {
  const base = createDefaultState();
  if (!parsed) return base;
  const accepted = Boolean(
    parsed.acceptedDisclaimer || parsed.consentRecord?.accepted,
  );
  return {
    acceptedDisclaimer: accepted,
    consentRecord: parsed.consentRecord
      ? {
          accepted: Boolean(parsed.consentRecord.accepted || accepted),
          acceptedAt: parsed.consentRecord.acceptedAt,
          ageGroup:
            parsed.consentRecord.ageGroup === 'minor_with_guardian'
              ? 'minor_with_guardian'
              : 'adult',
        }
      : {...base.consentRecord, accepted},
    researchConfig: parsed.researchConfig
      ? {
          enabled: Boolean(parsed.researchConfig.enabled),
          participantNumber: Number(parsed.researchConfig.participantNumber) || 1,
          appVersion: parsed.researchConfig.appVersion || APP_VERSION,
          studyStartDateKey:
            parsed.researchConfig.studyStartDateKey ||
            base.researchConfig.studyStartDateKey,
        }
      : base.researchConfig,
    participantCode:
      typeof parsed.participantCode === 'string' && parsed.participantCode
        ? parsed.participantCode
        : base.participantCode,
    entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    obsessionItems: Array.isArray(parsed.obsessionItems)
      ? parsed.obsessionItems
      : base.obsessionItems,
    obsessionLogs: Array.isArray(parsed.obsessionLogs)
      ? parsed.obsessionLogs
      : [],
    selectedValues: Array.isArray(parsed.selectedValues)
      ? parsed.selectedValues
      : base.selectedValues,
    valueSteps: Array.isArray(parsed.valueSteps) ? parsed.valueSteps : [],
    susSubmissions: Array.isArray(parsed.susSubmissions)
      ? parsed.susSubmissions
      : [],
    scaleSubmissions: Array.isArray(parsed.scaleSubmissions)
      ? parsed.scaleSubmissions
      : [],
    patternReport: parsed.patternReport ?? null,
    safetyPlan: parsed.safetyPlan
      ? {
          contacts: Array.isArray(parsed.safetyPlan.contacts)
            ? parsed.safetyPlan.contacts
            : [],
          personalSteps: Array.isArray(parsed.safetyPlan.personalSteps)
            ? parsed.safetyPlan.personalSteps
            : base.safetyPlan.personalSteps,
          safeEnvironmentNote:
            typeof parsed.safetyPlan.safeEnvironmentNote === 'string'
              ? parsed.safetyPlan.safeEnvironmentNote
              : base.safetyPlan.safeEnvironmentNote,
        }
      : base.safetyPlan,
    reminders: parsed.reminders
      ? {
          enabled: Boolean(parsed.reminders.enabled),
          journalTime: parsed.reminders.journalTime || '20:30',
          copingTime: parsed.reminders.copingTime || '14:00',
          lastFiredDateKey: parsed.reminders.lastFiredDateKey,
        }
      : base.reminders,
    preferences: parsed.preferences
      ? {
          appMode:
            parsed.preferences.appMode === 'detailed' ? 'detailed' : 'simple',
          darkMode: Boolean(parsed.preferences.darkMode),
          fontScale:
            parsed.preferences.fontScale === 'sm' ||
            parsed.preferences.fontScale === 'lg'
              ? parsed.preferences.fontScale
              : 'md',
          voiceGuideEnabled:
            parsed.preferences.voiceGuideEnabled !== undefined
              ? Boolean(parsed.preferences.voiceGuideEnabled)
              : true,
          softDailyLimit:
            typeof parsed.preferences.softDailyLimit === 'number' &&
            parsed.preferences.softDailyLimit >= 2 &&
            parsed.preferences.softDailyLimit <= 10
              ? parsed.preferences.softDailyLimit
              : DEFAULT_SOFT_DAILY_LIMIT,
        }
      : base.preferences,
    benchmarkHistory: Array.isArray(parsed.benchmarkHistory)
      ? parsed.benchmarkHistory
      : [],
  };
}

export function generateParticipantCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `UYN-${suffix}`;
}

export function getEffectiveParticipantCode(state: UyanikState): string {
  if (state.researchConfig?.enabled) {
    return formatResearchParticipantCode(state.researchConfig.participantNumber);
  }
  return state.participantCode;
}

export function computeStudyDays(studyStartDateKey: string): number {
  const parts = studyStartDateKey.split('-').map(Number);
  if (parts.length !== 3) return 1;
  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - start.getTime()) / 86400000);
  return Math.max(1, diff + 1);
}

export function toDateKey(date: Date | number = new Date()): string {
  const d = typeof date === 'number' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatTurkishDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function loadUyanikState(): UyanikState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return normalizeUyanikState(JSON.parse(raw) as Partial<UyanikState>);
  } catch {
    return createDefaultState();
  }
}

export function saveUyanikState(state: UyanikState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota unavailable
  }
}

export function clearPlainUyanikStorage(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function clearAllUyanikData(): UyanikState {
  const fresh: UyanikState = {
    ...createDefaultState(),
    acceptedDisclaimer: true,
    consentRecord: {
      accepted: true,
      acceptedAt: Date.now(),
      ageGroup: 'adult',
    },
  };
  saveUyanikState(fresh);
  return fresh;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  activeDateKeys: Set<string>;
  loggedToday: boolean;
}

export function computeStreaks(
  entries: JournalEntry[],
  sessions: CopingSession[],
): StreakStats {
  const activeDateKeys = new Set<string>();
  for (const e of entries) activeDateKeys.add(e.dateKey);
  for (const s of sessions) activeDateKeys.add(s.dateKey);

  const todayKey = toDateKey(new Date());
  const loggedToday = activeDateKeys.has(todayKey);

  if (activeDateKeys.size === 0) {
    return {currentStreak: 0, longestStreak: 0, activeDateKeys, loggedToday};
  }

  let currentStreak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!loggedToday) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (activeDateKeys.has(toDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const sortedDates = Array.from(activeDateKeys).sort();
  let longestStreak = 0;
  let running = 0;
  let prevTime: number | null = null;

  for (const dk of sortedDates) {
    const [y, m, d] = dk.split('-').map(Number);
    const t = new Date(y, m - 1, d).getTime();
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = t;
  }

  return {currentStreak, longestStreak, activeDateKeys, loggedToday};
}

export function calculateSusScore(answers: number[]): number {
  if (answers.length !== 10) return 0;
  let total = 0;
  for (let i = 0; i < 10; i++) {
    const val = Math.min(5, Math.max(1, Math.round(answers[i])));
    total += i % 2 === 0 ? val - 1 : 5 - val;
  }
  return Math.round(total * 2.5 * 10) / 10;
}

export function calculateOciStyleSubscales(
  answers: number[],
): SymptomScaleSubmission['subscales'] {
  const sum = (indices: number[]) =>
    indices.reduce((acc, idx) => acc + (answers[idx] || 0), 0);
  return {
    hoarding: sum([0, 6, 12]),
    checking: sum([1, 7, 13]),
    ordering: sum([2, 8, 14]),
    neutralizing: sum([3, 9, 15]),
    washing: sum([4, 10, 16]),
    obsessing: sum([5, 11, 17]),
  };
}

export function triggerDownload(
  filename: string,
  content: string,
  mimeType: string,
): void {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAnonymizedJson(state: UyanikState): void {
  const effectiveCode = getEffectiveParticipantCode(state);
  const studyDays = computeStudyDays(state.researchConfig.studyStartDateKey);
  const payload = {
    exportedAt: new Date().toISOString(),
    participantCode: effectiveCode,
    researchMetadata: {
      researchModeEnabled: state.researchConfig.enabled,
      appVersion: state.researchConfig.appVersion,
      studyStartDateKey: state.researchConfig.studyStartDateKey,
      studyDays,
      consentAgeGroup: state.consentRecord.ageGroup,
    },
    summary: {
      totalEntries: state.entries.length,
      totalCopingSessions: state.sessions.length,
      obsessionLogs: state.obsessionLogs.length,
      valueStepsCompleted: state.valueSteps.length,
      susEvaluations: state.susSubmissions.length,
      scaleEvaluations: state.scaleSubmissions.length,
      benchmarks: state.benchmarkHistory.length,
    },
    entries: state.entries.map((e) => ({
      id: e.id,
      dateKey: e.dateKey,
      hour: new Date(e.timestamp).getHours(),
      anxietyBefore: e.anxietyBefore,
      actionTaken: e.actionTaken,
      hasAvoidedSituation: Boolean(e.avoidedSituation),
      offlinePatterns: (e.offlinePatterns || []).map((p) => p.label),
      theme: e.aiAnalysis?.theme ?? 'Analiz Edilmedi',
      cognitivePattern: e.aiAnalysis?.cognitivePattern ?? null,
      riskLevel: e.aiAnalysis?.riskLevel ?? null,
      reassuranceAvoided: e.aiAnalysis?.reassuranceAvoided ?? null,
      aiLatencyMs: e.aiLatencyMs ?? null,
      charLength: e.thoughtText.length,
    })),
    copingSessions: state.sessions.map((s) => ({
      id: s.id,
      dateKey: s.dateKey,
      tool: s.tool,
      durationSec: s.durationSec,
      anxietyBefore: s.anxietyBefore,
      anxietyAfter: s.anxietyAfter,
      delta: s.delta,
      wavePoints: s.wavePoints || [],
    })),
    obsessionLogs: state.obsessionLogs,
    valueSteps: state.valueSteps.map((v) => ({
      dateKey: v.dateKey,
      category: v.category,
      replacedCompulsion: v.replacedCompulsion,
    })),
    susSubmissions: state.susSubmissions,
    scaleSubmissions: state.scaleSubmissions,
    benchmarkHistory: state.benchmarkHistory,
  };
  triggerDownload(
    `uyanik-tubitak-veri-${effectiveCode}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
  );
}

export function exportAnonymizedCsv(state: UyanikState): void {
  const effectiveCode = getEffectiveParticipantCode(state);
  const studyDays = computeStudyDays(state.researchConfig.studyStartDateKey);
  const appVer = state.researchConfig.appVersion;

  const header = [
    'Kayit_Tipi',
    'Katilimci_Kodu',
    'Uygulama_Surumu',
    'Calisma_Gunu',
    'Tarih',
    'Saat',
    'Arac_veya_Tema',
    'On_Kaygi',
    'Son_Kaygi',
    'Kaygi_Farki',
    'Tepki_veya_Sure_Sn',
    'Dalga_Noktasi_Sayisi',
    'Cevrimdisi_Kalip',
    'AI_Yanit_Suresi_ms',
    'Olcek_veya_SUS_Puani',
  ].join(',');

  const rows: string[] = [header];

  for (const e of state.entries) {
    const patterns = (e.offlinePatterns || []).map((p) => p.label).join(' | ');
    rows.push(
      [
        'Dusunce_Kaydi',
        effectiveCode,
        appVer,
        studyDays,
        e.dateKey,
        new Date(e.timestamp).getHours(),
        `"${(e.aiAnalysis?.theme ?? 'Belirtilmedi').replace(/"/g, '""')}"`,
        e.anxietyBefore,
        '',
        '',
        e.actionTaken,
        '',
        `"${patterns.replace(/"/g, '""')}"`,
        e.aiLatencyMs ?? '',
        '',
      ].join(','),
    );
  }

  for (const s of state.sessions) {
    rows.push(
      [
        'Bas_Etme_Oturumu',
        effectiveCode,
        appVer,
        studyDays,
        s.dateKey,
        new Date(s.timestamp).getHours(),
        s.tool,
        s.anxietyBefore,
        s.anxietyAfter,
        s.delta,
        s.durationSec,
        s.wavePoints ? s.wavePoints.length : 0,
        '',
        '',
        '',
      ].join(','),
    );
  }

  for (const ol of state.obsessionLogs) {
    rows.push(
      [
        'Obsesyon_Takibi',
        effectiveCode,
        appVer,
        studyDays,
        ol.dateKey,
        new Date(ol.timestamp).getHours(),
        ol.resisted ? 'Erteledi' : 'Rituel_Yapildi',
        ol.distressScore,
        '',
        '',
        ol.ritualMinutes * 60,
        '',
        '',
        '',
        ol.frequencyScore,
      ].join(','),
    );
  }

  for (const v of state.valueSteps) {
    rows.push(
      [
        'Deger_Adimi',
        effectiveCode,
        appVer,
        studyDays,
        v.dateKey,
        new Date(v.timestamp).getHours(),
        v.category,
        '',
        '',
        '',
        v.replacedCompulsion ? 'Zorlantinin_Yerine' : 'Genel_Adim',
        '',
        '',
        '',
        '',
      ].join(','),
    );
  }

  for (const sub of state.susSubmissions) {
    rows.push(
      [
        'SUS_Degerlendirme',
        effectiveCode,
        appVer,
        studyDays,
        toDateKey(sub.timestamp),
        new Date(sub.timestamp).getHours(),
        'SUS-10',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        sub.score,
      ].join(','),
    );
  }

  for (const sc of state.scaleSubmissions) {
    rows.push(
      [
        'Belirti_Olcegi',
        effectiveCode,
        appVer,
        studyDays,
        sc.dateKey,
        new Date(sc.timestamp).getHours(),
        'OCI-18-Takip',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        sc.totalScore,
      ].join(','),
    );
  }

  triggerDownload(
    `uyanik-tubitak-tablo-${effectiveCode}.csv`,
    '\uFEFF' + rows.join('\n'),
    'text/csv;charset=utf-8',
  );
}

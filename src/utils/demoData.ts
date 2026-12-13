import type {
  CopingSession,
  JournalEntry,
  ObsessionCheckLog,
  ObsessionItem,
  UyanikState,
  ValueStepLog,
} from '../types/uyanik';
import {detectTurkishCognitivePatterns} from './turkishPatterns';

const DEMO_ACTIVE_KEY = 'uyanik_demo_active_v1';
const DEMO_STATE_KEY = 'uyanik_demo_state_v1';

function dateKeyOffset(daysAgo: number, hour = 14, minute = 20): {
  dateKey: string;
  timestamp: number;
} {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return {dateKey: `${y}-${m}-${day}`, timestamp: d.getTime()};
}

export function isDemoModeActive(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(DEMO_ACTIVE_KEY) === '1';
}

export function setDemoModeActive(active: boolean): void {
  if (typeof window === 'undefined') return;
  if (active) {
    window.localStorage.setItem(DEMO_ACTIVE_KEY, '1');
  } else {
    window.localStorage.removeItem(DEMO_ACTIVE_KEY);
  }
}

export function saveDemoState(state: UyanikState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function loadDemoState(): UyanikState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEMO_STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UyanikState;
  } catch {
    return null;
  }
}

export function clearDemoState(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(DEMO_STATE_KEY);
  window.localStorage.removeItem(DEMO_ACTIVE_KEY);
}

export function buildJuryDemoState(basePreferences: UyanikState['preferences']): UyanikState {
  const start = dateKeyOffset(24, 9, 0);

  const sampleThoughts: Array<{
    daysAgo: number;
    hour: number;
    anxiety: number;
    thought: string;
    urge: string;
    action: JournalEntry['actionTaken'];
    avoidedSituation?: string;
    theme: string;
    latency: number;
  }> = [
    {
      daysAgo: 23,
      hour: 21,
      anxiety: 8,
      thought: 'Ya evden çıkarken ocağı açık bıraktıysam ve yangın çıkarsa diye düşündüm.',
      urge: 'Geri dönüp ocağı 4 kez kontrol etme isteği',
      action: 'performed',
      theme: 'Kontrol ve Şüphe',
      latency: 640,
    },
    {
      daysAgo: 21,
      hour: 15,
      anxiety: 7,
      thought: 'Otobüs tutamağına dokundum, ellerimin tamamen temiz olduğundan emin olmalıyım.',
      urge: 'Eve varana kadar hiçbir şeye dokunmama',
      action: 'avoided',
      avoidedSituation: 'Toplu taşıma tutamakları',
      theme: 'Bulaşma ve Temizlik',
      latency: 590,
    },
    {
      daysAgo: 19,
      hour: 22,
      anxiety: 8,
      thought: 'Aklımdan geçen olumsuz bir söz yüzünden kötü biri miyim diye içimden iyi düşünce tekrar ettim.',
      urge: 'İçimden 7 kez zihinsel cümle tekrarlama',
      action: 'mental_ritual',
      theme: 'Zarar / İstem Dışı Düşünce',
      latency: 710,
    },
    {
      daysAgo: 17,
      hour: 19,
      anxiety: 7,
      thought: 'Kapıyı gerçekten kilitledim mi emin olamıyorum, anneme kesin kilitledin mi diye sormak istedim.',
      urge: 'Yakınıma onaylatma / güvence isteme',
      action: 'reassurance_sought',
      theme: 'Kontrol ve Şüphe',
      latency: 615,
    },
    {
      daysAgo: 15,
      hour: 16,
      anxiety: 6,
      thought: 'Mutfaktaki bıçakları görünce istem dışı zarar düşüncesi geldi ve mutfağa girmekten kaçındım.',
      urge: 'Mutfaktan uzak durma',
      action: 'avoided',
      avoidedSituation: 'Mutfak tezgâhı',
      theme: 'Zarar / İstem Dışı Düşünce',
      latency: 550,
    },
    {
      daysAgo: 13,
      hour: 20,
      anxiety: 7,
      thought: 'Masadaki defterler tam simetrik durmazsa ders çalışamayacakmışım gibi geldi, 3 dk geciktirdim.',
      urge: 'Defterlerin açısını hizalama',
      action: 'delayed',
      theme: 'Düzen ve Simetri',
      latency: 580,
    },
    {
      daysAgo: 11,
      hour: 14,
      anxiety: 6,
      thought: 'Acaba dün arkadaşıma yanlış bir şey mi söyledim diye kafamda saatlerce döndürmek istedim.',
      urge: 'Konuşmayı zihinde baştan sona analiz etme',
      action: 'observing',
      theme: 'Ruminasyon',
      latency: 520,
    },
    {
      daysAgo: 9,
      hour: 21,
      anxiety: 6,
      thought: 'Umumi kapı koluna dokunduktan sonra yıkamadan önce 5 dakika bekledim.',
      urge: 'Hemen sabunla tekrar yıkama',
      action: 'delayed',
      theme: 'Bulaşma ve Temizlik',
      latency: 540,
    },
    {
      daysAgo: 7,
      hour: 18,
      anxiety: 5,
      thought: 'Fırın düğmesi kapalı görünüyordu ama fotoğrafını çekmem gerek diye düşündüm, direnç gösterdim.',
      urge: 'Fotoğraf çekip tekrar bakma',
      action: 'resisted',
      theme: 'Kontrol ve Şüphe',
      latency: 495,
    },
    {
      daysAgo: 5,
      hour: 22,
      anxiety: 6,
      thought: 'Sınavda kesin hata yaptım düşüncesiyle sayıları sayma dürtüsü geldi.',
      urge: 'İçimden çift sayıları sayma',
      action: 'mental_ritual',
      theme: 'Ruminasyon',
      latency: 605,
    },
    {
      daysAgo: 3,
      hour: 17,
      anxiety: 5,
      thought: 'Çantam yere değdi, kesin kirlendi şüphesi geldi ama silmeden devam ettim.',
      urge: 'Islak mendille çantayı silme',
      action: 'resisted',
      theme: 'Bulaşma ve Temizlik',
      latency: 510,
    },
    {
      daysAgo: 1,
      hour: 20,
      anxiety: 4,
      thought: 'Evden çıkarken kapıyı sadece bir kez kontrol edip belirsizlikle yürüyüşe çıktım.',
      urge: 'Geri dönüp kulp yoklama',
      action: 'delayed',
      theme: 'Kontrol ve Şüphe',
      latency: 470,
    },
    {
      daysAgo: 0,
      hour: 11,
      anxiety: 4,
      thought: 'Acaba e-postayı yanlış kişiye mi attım şüphesi geldi, tekrar kontrol etmeden derse odaklandım.',
      urge: 'Gönderilenler klasörünü 3 kez açma',
      action: 'observing',
      theme: 'Kontrol ve Şüphe',
      latency: 485,
    },
  ];

  const entries: JournalEntry[] = sampleThoughts.map((item, idx) => {
    const dt = dateKeyOffset(item.daysAgo, item.hour, 15);
    const offlinePatterns = detectTurkishCognitivePatterns(item.thought);
    return {
      id: `demo_ent_${idx}`,
      participantCode: 'P01',
      timestamp: dt.timestamp,
      dateKey: dt.dateKey,
      anxietyBefore: item.anxiety,
      thoughtText: item.thought,
      compulsionUrge: item.urge,
      actionTaken: item.action,
      avoidedSituation: item.avoidedSituation,
      offlinePatterns,
      aiLatencyMs: item.latency,
      aiModel: 'gemini-4-hydrogen',
      aiAnalysis: {
        theme: item.theme,
        cognitivePattern:
          offlinePatterns[0]?.label || 'Belirsizliğe Tahammülsüzlük',
        awarenessNote:
          'Zihniniz şu an belirsizliği tehlike gibi işaretleyen bir alarm üretiyor; bu hissin geçici olduğunu gözlemleyebilirsiniz.',
        nextStep:
          'Ritüeli veya onay aramayı 5 dakika erteleyip dikkatinizi bulunduğunuz ortamdaki fiziksel bir eyleme yönlendirin.',
        recommendedTool: idx % 3 === 0 ? 'delay' : idx % 3 === 1 ? 'breathing' : 'grounding',
        riskLevel: item.anxiety >= 8 ? 'elevated' : 'normal',
        reassuranceAvoided: true,
      },
    };
  });

  const sessions: CopingSession[] = [
    {
      id: 'demo_ses_1',
      tool: 'delay',
      ...dateKeyOffset(20, 21, 30),
      durationSec: 300,
      anxietyBefore: 8,
      anxietyAfter: 5,
      delta: 3,
      wavePoints: [
        {elapsedSec: 0, label: '0 dk', anxiety: 8},
        {elapsedSec: 60, label: '1 dk', anxiety: 8},
        {elapsedSec: 120, label: '2 dk', anxiety: 7},
        {elapsedSec: 180, label: '3 dk', anxiety: 6},
        {elapsedSec: 240, label: '4 dk', anxiety: 5},
        {elapsedSec: 300, label: '5 dk', anxiety: 5},
      ],
    },
    {
      id: 'demo_ses_2',
      tool: 'breathing',
      ...dateKeyOffset(16, 18, 10),
      durationSec: 180,
      anxietyBefore: 7,
      anxietyAfter: 4,
      delta: 3,
      wavePoints: [
        {elapsedSec: 0, label: '0 dk', anxiety: 7},
        {elapsedSec: 60, label: '1 dk', anxiety: 6},
        {elapsedSec: 120, label: '2 dk', anxiety: 5},
        {elapsedSec: 180, label: '3 dk', anxiety: 4},
      ],
    },
    {
      id: 'demo_ses_3',
      tool: 'delay',
      ...dateKeyOffset(12, 20, 15),
      durationSec: 300,
      anxietyBefore: 7,
      anxietyAfter: 3,
      delta: 4,
      wavePoints: [
        {elapsedSec: 0, label: '0 dk', anxiety: 7},
        {elapsedSec: 60, label: '1 dk', anxiety: 8},
        {elapsedSec: 120, label: '2 dk', anxiety: 6},
        {elapsedSec: 180, label: '3 dk', anxiety: 5},
        {elapsedSec: 240, label: '4 dk', anxiety: 4},
        {elapsedSec: 300, label: '5 dk', anxiety: 3},
      ],
    },
    {
      id: 'demo_ses_4',
      tool: 'grounding',
      ...dateKeyOffset(8, 15, 45),
      durationSec: 195,
      anxietyBefore: 6,
      anxietyAfter: 3,
      delta: 3,
      wavePoints: [
        {elapsedSec: 0, label: '0 dk', anxiety: 6},
        {elapsedSec: 60, label: '1 dk', anxiety: 5},
        {elapsedSec: 120, label: '2 dk', anxiety: 4},
        {elapsedSec: 195, label: '3 dk', anxiety: 3},
      ],
    },
    {
      id: 'demo_ses_5',
      tool: 'delay',
      ...dateKeyOffset(4, 21, 5),
      durationSec: 360,
      anxietyBefore: 6,
      anxietyAfter: 2,
      delta: 4,
      wavePoints: [
        {elapsedSec: 0, label: '0 dk', anxiety: 6},
        {elapsedSec: 60, label: '1 dk', anxiety: 7},
        {elapsedSec: 120, label: '2 dk', anxiety: 5},
        {elapsedSec: 180, label: '3 dk', anxiety: 4},
        {elapsedSec: 240, label: '4 dk', anxiety: 3},
        {elapsedSec: 360, label: '6 dk', anxiety: 2},
      ],
    },
    {
      id: 'demo_ses_6',
      tool: 'delay',
      ...dateKeyOffset(1, 20, 20),
      durationSec: 300,
      anxietyBefore: 5,
      anxietyAfter: 2,
      delta: 3,
      wavePoints: [
        {elapsedSec: 0, label: '0 dk', anxiety: 5},
        {elapsedSec: 60, label: '1 dk', anxiety: 5},
        {elapsedSec: 120, label: '2 dk', anxiety: 4},
        {elapsedSec: 180, label: '3 dk', anxiety: 3},
        {elapsedSec: 240, label: '4 dk', anxiety: 2},
        {elapsedSec: 300, label: '5 dk', anxiety: 2},
      ],
    },
  ];

  const obsessionItems: ObsessionItem[] = [
    {
      id: 'obs_1',
      title: 'Kapı kilidi ve ocak kontrol şüphesi',
      category: 'Kontrol',
      hasMentalRitual: false,
      hasAvoidance: true,
      createdAt: start.timestamp,
    },
    {
      id: 'obs_2',
      title: 'Dış mekân yüzeylerinden bulaşma kaygısı',
      category: 'Bulaşma',
      hasMentalRitual: false,
      hasAvoidance: true,
      createdAt: start.timestamp,
    },
    {
      id: 'obs_3',
      title: 'İstem dışı zarar düşüncesi ve zihinsel nötralizasyon',
      category: 'Zarar / İstem Dışı',
      hasMentalRitual: true,
      hasAvoidance: true,
      createdAt: start.timestamp,
    },
  ];

  const obsessionLogs: ObsessionCheckLog[] = [
    {
      id: 'olog_1',
      obsessionId: 'obs_1',
      ...dateKeyOffset(21, 21, 0),
      frequencyScore: 8,
      distressScore: 8,
      ritualMinutes: 35,
      resisted: false,
    },
    {
      id: 'olog_2',
      obsessionId: 'obs_2',
      ...dateKeyOffset(14, 19, 0),
      frequencyScore: 7,
      distressScore: 7,
      ritualMinutes: 25,
      resisted: false,
    },
    {
      id: 'olog_3',
      obsessionId: 'obs_1',
      ...dateKeyOffset(7, 20, 0),
      frequencyScore: 5,
      distressScore: 5,
      ritualMinutes: 12,
      resisted: true,
    },
    {
      id: 'olog_4',
      obsessionId: 'obs_3',
      ...dateKeyOffset(3, 18, 30),
      frequencyScore: 4,
      distressScore: 4,
      ritualMinutes: 10,
      resisted: true,
    },
    {
      id: 'olog_5',
      obsessionId: 'obs_1',
      ...dateKeyOffset(0, 12, 0),
      frequencyScore: 3,
      distressScore: 4,
      ritualMinutes: 6,
      resisted: true,
    },
  ];

  const valueSteps: ValueStepLog[] = [
    {
      id: 'val_1',
      category: 'arkadas',
      stepText: 'Zorlantıyı beklerken arkadaşıma 5 dakika ayırıp halini sordum.',
      ...dateKeyOffset(10, 17, 0),
      replacedCompulsion: true,
    },
    {
      id: 'val_2',
      category: 'okul_is',
      stepText: 'Kontrol dürtüsüne rağmen 25 dk kesintisiz ders/proje çalıştım.',
      ...dateKeyOffset(5, 16, 0),
      replacedCompulsion: true,
    },
    {
      id: 'val_3',
      category: 'aile',
      stepText: 'Akşam yemeğinde ailemle güvence istemeden sohbet ettim.',
      ...dateKeyOffset(2, 19, 30),
      replacedCompulsion: true,
    },
    {
      id: 'val_4',
      category: 'hobi',
      stepText: 'Ellerimi tekrar yıkamak yerine 15 sayfa kitap okudum.',
      ...dateKeyOffset(0, 13, 0),
      replacedCompulsion: true,
    },
  ];

  return {
    acceptedDisclaimer: true,
    consentRecord: {
      accepted: true,
      acceptedAt: start.timestamp,
      ageGroup: 'adult',
    },
    researchConfig: {
      enabled: true,
      participantNumber: 1,
      appVersion: 'v2.4-tubitak',
      studyStartDateKey: start.dateKey,
    },
    participantCode: 'P01',
    entries,
    sessions,
    obsessionItems,
    obsessionLogs,
    selectedValues: ['aile', 'okul_is', 'arkadas', 'hobi'],
    valueSteps,
    susSubmissions: [
      {
        id: 'demo_sus_1',
        participantCode: 'P01',
        timestamp: dateKeyOffset(10, 15, 0).timestamp,
        answers: [4, 2, 5, 1, 4, 2, 5, 1, 4, 2],
        score: 85,
      },
      {
        id: 'demo_sus_2',
        participantCode: 'P02',
        timestamp: dateKeyOffset(2, 14, 0).timestamp,
        answers: [5, 1, 5, 2, 5, 1, 5, 2, 5, 1],
        score: 92.5,
      },
    ],
    scaleSubmissions: [
      {
        id: 'demo_scl_1',
        participantCode: 'P01',
        ...dateKeyOffset(22, 10, 0),
        answers: Array(18).fill(2),
        totalScore: 36,
        subscales: {
          hoarding: 4,
          checking: 8,
          ordering: 5,
          neutralizing: 6,
          washing: 7,
          obsessing: 6,
        },
      },
      {
        id: 'demo_scl_2',
        participantCode: 'P01',
        ...dateKeyOffset(1, 10, 0),
        answers: Array(18).fill(1),
        totalScore: 22,
        subscales: {
          hoarding: 3,
          checking: 5,
          ordering: 3,
          neutralizing: 3,
          washing: 4,
          obsessing: 4,
        },
      },
    ],
    patternReport: {
      dominantThemes: ['Kontrol ve Şüphe', 'Bulaşma ve Temizlik'],
      peakTimeWindow: 'Akşam (18:00 - 23:00)',
      behavioralInsight:
        'Kayıtların ilk haftasında akşam saatlerinde kontrol ve güvence arama belirginken, son 10 günde erteleme ve değer odaklı adımların arttığı görülmektedir.',
      nonReassuranceStrategy:
        'Akşam evden çıkış veya yatış rutininde kontrol isteği geldiğinde fotoğraf çekmeden ve yakınlara sormadan 5 dakikalık dürtü dalgası sayacı başlatın.',
      tubitakFindingsNote:
        '24 günlük öz-izlem sürecinde oturum sonrası ortalama kaygı puanında 3.3 puanlık düşüş ve zorlantıya ayrılan sürede %75’in üzerinde azalma gözlenmiştir.',
      latencyMs: 560,
      generatedAt: dateKeyOffset(1, 21, 0).timestamp,
    },
    safetyPlan: {
      contacts: [
        {
          id: 'demo_cnt_1',
          name: 'Okul Psikolojik Danışmanı',
          relation: 'PDR Uzmanı',
          phone: '0500 000 00 00',
        },
      ],
      personalSteps: [
        'Şu an dürtü var düğmesiyle 5 dakika erteleme sayacını açıyorum.',
        'Dürtünün dalga grafiğinde yükselip inişini 1 dakikalık aralıklarla puanlıyorum.',
      ],
      safeEnvironmentNote: 'Açık ve aydınlık ortak yaşam alanına geçiyorum.',
    },
    reminders: {
      enabled: true,
      journalTime: '20:30',
      copingTime: '14:00',
    },
    preferences: {
      ...basePreferences,
    },
    benchmarkHistory: [
      {
        id: 'demo_bmk_1',
        timestamp: dateKeyOffset(3, 12, 0).timestamp,
        totalSamples: 120,
        accuracy: 91.7,
        macroF1: 90.4,
        avgLatencyMs: 38,
        perTheme: [
          {theme: 'Bulaşma ve Temizlik', support: 25, precision: 92, recall: 96, f1: 94},
          {theme: 'Kontrol ve Şüphe', support: 25, precision: 95.8, recall: 92, f1: 93.9},
          {theme: 'Zarar / İstem Dışı Düşünce', support: 20, precision: 89.5, recall: 85, f1: 87.2},
          {theme: 'Düzen ve Simetri', support: 25, precision: 91.7, recall: 88, f1: 89.8},
          {theme: 'Ruminasyon', support: 25, precision: 88, recall: 92, f1: 90},
        ],
        results: [],
      },
    ],
  };
}

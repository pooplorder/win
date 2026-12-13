export type TabId =
  | 'home'
  | 'journal'
  | 'obsessions'
  | 'coping'
  | 'calendar'
  | 'stats'
  | 'trends'
  | 'progress'
  | 'resources'
  | 'settings'
  | 'apk';

export type CopingToolId = 'breathing' | 'grounding' | 'delay';

export type ActionTaken =
  | 'delayed'
  | 'resisted'
  | 'observing'
  | 'reassurance_sought'
  | 'avoided'
  | 'mental_ritual'
  | 'performed';

export type RiskLevel = 'normal' | 'elevated' | 'crisis';

export type CrisisTier =
  | 'none'
  | 'high_anxiety'
  | 'compulsion_crisis'
  | 'self_harm';

export type FontScale = 'sm' | 'md' | 'lg';

export type AgeGroup = 'adult' | 'minor_with_guardian';

export type ValueCategory = 'aile' | 'okul_is' | 'arkadas' | 'hobi' | 'saglik';

export type AppMode = 'simple' | 'detailed';

export type SimpleIntentId =
  | 'urge_relief'
  | 'log_thought'
  | 'track_obsession'
  | 'view_progress'
  | 'support_resources';

export interface OfflinePatternMatch {
  patternId: string;
  label: string;
  matchedPhrases: string[];
  psychoNote: string;
}

export interface AiThoughtAnalysis {
  theme: string;
  cognitivePattern: string;
  awarenessNote: string;
  nextStep: string;
  recommendedTool: CopingToolId;
  riskLevel: RiskLevel;
  reassuranceAvoided: boolean;
  reassuranceFilterTriggered?: boolean;
  reassuranceFilterMatches?: string[];
}

export interface JournalEntry {
  id: string;
  participantCode: string;
  timestamp: number;
  dateKey: string; // YYYY-MM-DD in local time
  anxietyBefore: number; // 1..10
  thoughtText: string;
  compulsionUrge: string;
  actionTaken: ActionTaken;
  avoidedSituation?: string;
  offlinePatterns?: OfflinePatternMatch[];
  aiAnalysis?: AiThoughtAnalysis;
  aiLatencyMs?: number;
  aiModel?: string;
}

export interface UrgeWavePoint {
  elapsedSec: number;
  label: string;
  anxiety: number; // 1..10
}

export interface CopingSession {
  id: string;
  tool: CopingToolId;
  timestamp: number;
  dateKey: string;
  durationSec: number;
  anxietyBefore: number;
  anxietyAfter: number;
  delta: number; // anxietyBefore - anxietyAfter
  wavePoints?: UrgeWavePoint[];
}

export interface ObsessionItem {
  id: string;
  title: string;
  category:
    | 'Bulaşma'
    | 'Kontrol'
    | 'Zarar / İstem Dışı'
    | 'Simetri / Düzen'
    | 'Ruminasyon'
    | 'Dinî ve Ahlaki'
    | 'Diğer';
  hasMentalRitual: boolean;
  hasAvoidance: boolean;
  createdAt: number;
}

export interface ObsessionCheckLog {
  id: string;
  obsessionId: string;
  timestamp: number;
  dateKey: string;
  frequencyScore: number; // 1..10
  distressScore: number; // 1..10
  ritualMinutes: number; // time spent on compulsion today
  resisted: boolean;
  note?: string;
}

export interface ValueStepLog {
  id: string;
  category: ValueCategory;
  stepText: string;
  timestamp: number;
  dateKey: string;
  replacedCompulsion: boolean;
}

export interface PatternReport {
  dominantThemes: string[];
  peakTimeWindow: string;
  behavioralInsight: string;
  nonReassuranceStrategy: string;
  tubitakFindingsNote: string;
  latencyMs: number;
  generatedAt: number;
}

export interface SusSubmission {
  id: string;
  participantCode: string;
  timestamp: number;
  answers: number[]; // 10 items, 1..5
  score: number; // 0..100
}

export interface SymptomScaleSubmission {
  id: string;
  participantCode: string;
  timestamp: number;
  dateKey: string;
  answers: number[]; // 18 items, 0..4
  totalScore: number; // 0..72
  subscales: {
    washing: number;
    checking: number;
    ordering: number;
    obsessing: number;
    neutralizing: number;
    hoarding: number;
  };
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface SafetyPlan {
  contacts: EmergencyContact[];
  personalSteps: string[];
  safeEnvironmentNote: string;
}

export interface ReminderSettings {
  enabled: boolean;
  journalTime: string; // HH:MM
  copingTime: string; // HH:MM
  lastFiredDateKey?: string;
}

export interface AppPreferences {
  appMode: AppMode;
  darkMode: boolean;
  fontScale: FontScale;
  voiceGuideEnabled: boolean;
  softDailyLimit: number;
  riskHourAlertsEnabled?: boolean;
}

export interface ConsentRecord {
  accepted: boolean;
  acceptedAt?: number;
  ageGroup: AgeGroup;
}

export interface ResearchConfig {
  enabled: boolean;
  participantNumber: number; // maps to P01, P02...
  appVersion: string;
  studyStartDateKey: string;
}

export interface BenchmarkSampleResult {
  text: string;
  expectedTheme: string;
  predictedTheme: string;
  correct: boolean;
  latencyMs: number;
}

export interface BenchmarkSummary {
  id: string;
  timestamp: number;
  totalSamples: number;
  accuracy: number; // 0..100
  macroF1: number; // 0..100
  avgLatencyMs: number;
  perTheme: Array<{
    theme: string;
    support: number;
    precision: number;
    recall: number;
    f1: number;
  }>;
  results: BenchmarkSampleResult[];
}

export interface UyanikState {
  acceptedDisclaimer: boolean;
  consentRecord: ConsentRecord;
  researchConfig: ResearchConfig;
  participantCode: string;
  entries: JournalEntry[];
  sessions: CopingSession[];
  obsessionItems: ObsessionItem[];
  obsessionLogs: ObsessionCheckLog[];
  selectedValues: ValueCategory[];
  valueSteps: ValueStepLog[];
  susSubmissions: SusSubmission[];
  scaleSubmissions: SymptomScaleSubmission[];
  patternReport: PatternReport | null;
  safetyPlan: SafetyPlan;
  reminders: ReminderSettings;
  preferences: AppPreferences;
  benchmarkHistory: BenchmarkSummary[];
}

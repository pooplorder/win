import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CircleDot,
  Flame,
  PenLine,
  Quote,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  getDailyQuote,
  getRandomQuote,
  type AwarenessQuote,
} from '../data/quotes';
import type {
  CopingToolId,
  CrisisTier,
  JournalEntry,
  SimpleIntentId,
  TabId,
} from '../types/uyanik';
import {toDateKey} from '../utils/storage';
import {DailySituationForm} from './DailySituationForm';

export interface SimpleIntentOption {
  id: SimpleIntentId;
  title: string;
  description: string;
  targetTab: TabId;
  tabSet: TabId[];
  icon: React.ComponentType<{className?: string}>;
}

export const SIMPLE_INTENT_OPTIONS: SimpleIntentOption[] = [
  {
    id: 'urge_relief',
    title: 'Dürtü veya kaygımı yatıştırmak istiyorum',
    description: 'Nefes egzersizi, 5-4-3-2-1 dikkat kaydırma ve erteleme sayacı',
    targetTab: 'coping',
    tabSet: ['home', 'coping', 'resources', 'settings'],
    icon: CircleDot,
  },
  {
    id: 'log_thought',
    title: 'Geçmiş kayıtlarımı ve eğilimleri incelemek istiyorum',
    description: 'Günlük kayıt listesi ve tetikleyici eğilim analizi',
    targetTab: 'journal',
    tabSet: ['home', 'journal', 'trends', 'settings'],
    icon: PenLine,
  },
  {
    id: 'track_obsession',
    title: 'Takıntı ve ritüel süremi izlemek istiyorum',
    description: 'Obsesyon envanteri, günlük sıklık ve direnç takibi',
    targetTab: 'obsessions',
    tabSet: ['home', 'obsessions', 'coping', 'settings'],
    icon: Brain,
  },
  {
    id: 'view_progress',
    title: 'İlerlememi ve değer adımlarımı görmek istiyorum',
    description: 'Seri takvimi, değer adımları ve bilimsel istatistikler',
    targetTab: 'progress',
    tabSet: ['home', 'progress', 'stats', 'calendar', 'settings'],
    icon: TrendingUp,
  },
  {
    id: 'support_resources',
    title: 'Güvenlik planı ve destek rehberine bakmak istiyorum',
    description: 'Kişisel güvenlik planı, aile rehberi ve acil destek hatları',
    targetTab: 'resources',
    tabSet: ['home', 'resources', 'coping', 'settings'],
    icon: BookOpen,
  },
];

interface SimpleModeHubProps {
  participantCode: string;
  currentStreak: number;
  todayEntryCount: number;
  softDailyLimit: number;
  anxietyLevel: number;
  selectedIntent: SimpleIntentId | null;
  onChangeAnxiety: (val: number) => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onSelectIntent: (intent: SimpleIntentOption) => void;
  onOpenTool: (tool: CopingToolId) => void;
  onOpenValues: () => void;
  onTriggerCrisis: (
    reason?: string,
    isSelfHarmUrgent?: boolean,
    tier?: CrisisTier,
  ) => void;
  onSwitchToDetailed: () => void;
}

export const SimpleModeHub: React.FC<SimpleModeHubProps> = ({
  participantCode,
  currentStreak,
  todayEntryCount,
  softDailyLimit,
  anxietyLevel,
  selectedIntent,
  onChangeAnxiety,
  onSaveEntry,
  onSelectIntent,
  onOpenTool,
  onOpenValues,
  onTriggerCrisis,
  onSwitchToDetailed,
}) => {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [quote, setQuote] = useState<AwarenessQuote>(() =>
    getDailyQuote(todayKey),
  );

  return (
    <div className="space-y-4 pb-3">
      {/* Compact status strip */}
      <div className="flex items-center justify-between px-1 text-xs text-violet-100/90">
        <div className="flex items-center gap-1.5">
          <Flame
            className={`w-4 h-4 ${
              currentStreak > 0 ? 'text-amber-300' : 'text-violet-300/60'
            }`}
          />
          <span className="font-mono font-semibold tabular-nums">
            {currentStreak} gün seri
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-violet-200/80">
            Bugün {todayEntryCount} kayıt
          </span>
        </div>
        <span className="font-mono text-[11px] text-violet-200/75 tabular-nums">
          {participantCode}
        </span>
      </div>

      {/* 1-Tap Instant Urge Delay Button */}
      <button
        type="button"
        onClick={() => onOpenTool('delay')}
        className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white px-4 py-3 shadow-lg flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
      >
        <div className="flex items-center gap-3 text-left">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold leading-tight">
              Şu an dürtü var — Hemen Ertele
            </p>
            <p className="text-[11px] text-amber-50">
              Hiçbir form açmadan doğrudan erteleme sayacını başlat
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </button>

      {/* Quick Crisis & Ethical Support Screen Access */}
      <button
        type="button"
        onClick={() =>
          onTriggerCrisis(
            undefined,
            false,
            anxietyLevel >= 9
              ? 'compulsion_crisis'
              : anxietyLevel >= 8
                ? 'high_anxiety'
                : 'none',
          )
        }
        className="w-full min-h-[46px] rounded-2xl bg-white/12 hover:bg-white/18 backdrop-blur-md border border-white/18 text-white px-4 py-2.5 flex items-center justify-between gap-2 transition-colors"
      >
        <div className="flex items-center gap-2.5 text-left">
          <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
          <div>
            <p className="text-xs font-bold leading-tight">
              Kriz ve Profesyonel Destek Yönlendirme
            </p>
            <p className="text-[10px] text-violet-200/85">
              60 sn acil sakinleşme, güvenli bilgi, 112/183/182 ve güvenlik planı
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-violet-200 shrink-0" />
      </button>

      {/* Main Günlük Durum Form at top of Simple Mode */}
      <DailySituationForm
        participantCode={participantCode}
        todayEntryCount={todayEntryCount}
        softDailyLimit={softDailyLimit}
        anxietyLevel={anxietyLevel}
        onChangeAnxiety={onChangeAnxiety}
        onSaveEntry={onSaveEntry}
        onOpenTool={onOpenTool}
        onOpenValues={onOpenValues}
        onTriggerCrisis={onTriggerCrisis}
      />

      {/* Simple Mode Intent Prompt */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div>
          <h2 className="text-base font-extrabold text-[#241152] dark:text-violet-200">
            Şu an ne yapmak istiyorsun?
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Seçimine göre yalnızca ihtiyacın olan sekmeleri açarız.
          </p>
        </div>

        <div className="space-y-2">
          {SIMPLE_INTENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedIntent === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectIntent(opt)}
                className={`w-full min-h-[56px] rounded-2xl p-3 text-left flex items-center gap-3 transition-colors active:scale-[0.99] border ${
                  isSelected
                    ? 'bg-[#EFEAF9] dark:bg-[#2F1E5E] border-[#4D22B3] dark:border-violet-400'
                    : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent hover:bg-[#ECE6FA] dark:hover:bg-[#342266]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1E133B] text-[#4D22B3] dark:text-violet-300 flex items-center justify-center shrink-0 shadow-sm">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold leading-snug">{opt.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {opt.description}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
              </button>
            );
          })}
        </div>

        <div className="pt-1 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Tüm bilimsel sekmeleri görmek ister misin?</span>
          <button
            type="button"
            onClick={onSwitchToDetailed}
            className="min-h-[36px] px-2.5 rounded-lg font-semibold text-[#4D22B3] dark:text-violet-300 hover:bg-[#F5F3FA] dark:hover:bg-[#2A1B54] flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Detaylı Moda Geç</span>
          </button>
        </div>
      </div>

      {/* Daily Quote */}
      <div className="rounded-3xl bg-white/12 backdrop-blur-md border border-white/15 p-3.5 text-white">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <Quote className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/80">
                Günün Farkındalık Sözü
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/95">
                &ldquo;{quote.textTr}&rdquo;
              </p>
              <p className="mt-1 text-[11px] text-violet-200/80 font-medium">
                — {quote.author}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setQuote((prev) => getRandomQuote(prev.id))}
            aria-label="Başka rastgele söz göster"
            title="Başka söz getir"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

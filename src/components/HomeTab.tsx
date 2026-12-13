import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Flame,
  Quote,
  RefreshCw,
  Zap,
} from 'lucide-react';
import {
  getDailyQuote,
  getRandomQuote,
  type AwarenessQuote,
} from '../data/quotes';
import type {CopingToolId, CrisisTier, JournalEntry} from '../types/uyanik';
import {toDateKey} from '../utils/storage';
import {DailySituationForm} from './DailySituationForm';
import {
  BreathingIcon,
  DelayTimerIcon,
  GroundingIcon,
} from './UyanikLogo';

interface HomeTabProps {
  participantCode: string;
  currentStreak: number;
  loggedToday: boolean;
  todayEntryCount: number;
  softDailyLimit: number;
  anxietyLevel: number;
  onChangeAnxiety: (val: number) => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onOpenTool: (tool: CopingToolId) => void;
  onOpenValues: () => void;
  onTriggerCrisis: (
    reason?: string,
    isSelfHarmUrgent?: boolean,
    tier?: CrisisTier,
  ) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  participantCode,
  currentStreak,
  loggedToday,
  todayEntryCount,
  softDailyLimit,
  anxietyLevel,
  onChangeAnxiety,
  onSaveEntry,
  onOpenTool,
  onOpenValues,
  onTriggerCrisis,
}) => {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [quote, setQuote] = useState<AwarenessQuote>(() =>
    getDailyQuote(todayKey),
  );

  return (
    <div className="space-y-4 pb-3">
      {/* Compact Streak summary bar */}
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
            {loggedToday ? `Bugün ${todayEntryCount} kayıt` : 'Bugün henüz kayıt yok'}
          </span>
        </div>
        <span className="font-mono text-[11px] text-violet-200/75 tabular-nums">
          {participantCode}
        </span>
      </div>

      {/* 1-Tap Instant Urge Delay Button ("Şu an dürtü var") */}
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
              Form doldurmadan tek dokunuşla geciktirme molasını başlat
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </button>

      {/* Günün Farkındalık Sözü */}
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

      {/* Main Günlük Durum Form */}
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

      {/* Coping Methods Section */}
      <section aria-labelledby="bas-etme-heading" className="pt-1">
        <h2
          id="bas-etme-heading"
          className="text-sm font-bold tracking-wide text-white uppercase px-1 mb-2.5"
        >
          BAŞ ETME YÖNTEMLERİ
        </h2>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenTool('breathing')}
            className="rounded-2xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-3 text-left flex flex-col justify-between min-h-[146px] shadow-md active:scale-[0.98] transition-all"
          >
            <div className="text-[#2B145B] dark:text-violet-300">
              <BreathingIcon className="w-8 h-8" />
            </div>
            <div className="mt-2">
              <p className="text-xs font-extrabold leading-tight">
                NEFES EGZERSİZİ
              </p>
              <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                Sesli veya görsel nefesle sakinleşin.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('grounding')}
            className="rounded-2xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-3 text-left flex flex-col justify-between min-h-[146px] shadow-md active:scale-[0.98] transition-all"
          >
            <div className="text-[#2B145B] dark:text-violet-300">
              <GroundingIcon className="w-8 h-8" />
            </div>
            <div className="mt-2">
              <p className="text-xs font-extrabold leading-tight">
                DİKKAT KAYDIRMA
              </p>
              <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                5-4-3-2-1 ile şimdiki ana odaklanın.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenTool('delay')}
            className="rounded-2xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-3 text-left flex flex-col justify-between min-h-[146px] shadow-md active:scale-[0.98] transition-all"
          >
            <div className="text-[#2B145B] dark:text-violet-300">
              <DelayTimerIcon className="w-8 h-8" />
            </div>
            <div className="mt-2">
              <p className="text-xs font-extrabold leading-tight">
                GECİKTİRME ADIMI
              </p>
              <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                Dürtü dalgasını izleyip erteleyin.
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};

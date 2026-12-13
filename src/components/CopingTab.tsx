import React, {useMemo} from 'react';
import {Activity, ArrowRight, Clock, TrendingUp} from 'lucide-react';
import type {CopingSession, CopingToolId} from '../types/uyanik';
import {formatTime, formatTurkishDate} from '../utils/storage';
import {
  computeProgressiveDelayRecommendation,
  computeWeeklyDelayAverages,
  MAX_DELAY_MINUTES,
} from '../utils/progressiveDelay';
import {UrgeWaveSvg} from './CopingSheet';
import {
  BreathingIcon,
  DelayTimerIcon,
  GroundingIcon,
} from './UyanikLogo';

interface CopingTabProps {
  sessions: CopingSession[];
  onOpenTool: (tool: CopingToolId) => void;
}

const TOOL_CARDS: {
  id: CopingToolId;
  title: string;
  durationHint: string;
  description: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {
    id: 'breathing',
    title: 'Nefes Egzersizi (4-4-6)',
    durationHint: '2-3 dk · Sesli rehber destekli',
    description:
      'Düşünceyi çözmeye veya onaylamaya çalışmadan bedensel alarm yanıtını yavaşlatın.',
    icon: BreathingIcon,
  },
  {
    id: 'grounding',
    title: 'Dikkat Kaydırma (5-4-3-2-1)',
    durationHint: '3 dk · Duyusal odaklanma',
    description:
      'Zihinsel ruminasyondan çıkıp çevrenizdeki somut duyusal uyaranlara yönelin.',
    icon: GroundingIcon,
  },
  {
    id: 'delay',
    title: 'Geciktirme Adımı (Dürtü Dalgası)',
    durationHint: '3 / 5 / 10 dk · 1 dk dalga ölçümü',
    description:
      'Zorlantılı davranışı erteleyip her dakika kaygı dalgasının kendiliğinden yükseliş ve inişini gözlemleyin.',
    icon: DelayTimerIcon,
  },
];

const TOOL_NAMES: Record<CopingSession['tool'], string> = {
  breathing: 'Nefes Egzersizi',
  grounding: 'Dikkat Kaydırma',
  delay: 'Geciktirme Adımı',
};

export const CopingTab: React.FC<CopingTabProps> = ({
  sessions,
  onOpenTool,
}) => {
  const recentSessions = [...sessions]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 12);

  const latestWaveSession = recentSessions.find(
    (s) => s.wavePoints && s.wavePoints.length >= 2,
  );

  const delayRec = useMemo(
    () => computeProgressiveDelayRecommendation(sessions),
    [sessions],
  );
  const weeklyDelays = useMemo(
    () => computeWeeklyDelayAverages(sessions, 4),
    [sessions],
  );
  const maxWeeklyAvg = Math.max(
    5,
    ...weeklyDelays.map((w) => w.avgMinutes),
  );

  return (
    <div className="space-y-4 pb-3">
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Geciktirme ve Baş Etme Mikro-Rutinleri
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Her uygulama öncesi, mola içi dalga ve sonrası kaygı puanınız ölçülür
          </p>
        </div>

        <div className="space-y-2.5">
          {TOOL_CARDS.map((card) => {
            const Icon = card.icon;
            const hint =
              card.id === 'delay'
                ? `Önerilen: ${delayRec.recommendedMin} dk · Kademeli (üst sınır ${MAX_DELAY_MINUTES} dk)`
                : card.durationHint;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenTool(card.id)}
                className="w-full rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] hover:bg-[#ECE6FA] dark:hover:bg-[#342266] p-3.5 text-left flex items-center gap-3.5 transition-colors active:scale-[0.99]"
              >
                <div className="w-11 h-11 rounded-2xl bg-white dark:bg-[#1E133B] text-[#4D22B3] dark:text-violet-300 flex items-center justify-center shrink-0 shadow-sm">
                  <Icon className="w-7 h-7" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold">{card.title}</p>
                  <p className="text-[11px] text-[#4D22B3] dark:text-violet-300 font-medium mt-0.5">
                    {hint}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                    {card.description}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Progressive Delay & Weekly Average Delay Duration Chart */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Kademeli Geciktirme ve Haftalık Erteleme
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Haftalık ortalama erteleme süresi (dk)
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono font-bold text-[#4D22B3] dark:text-violet-300 shrink-0">
            Öneri: {delayRec.recommendedMin} dk
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Başarılı
            </p>
            <p className="font-mono font-bold text-sm tabular-nums text-[#4D22B3] dark:text-violet-300">
              {delayRec.completedDelayCount}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Ort. Süre
            </p>
            <p className="font-mono font-bold text-sm tabular-nums">
              {delayRec.averageDelayMin > 0 ? `${delayRec.averageDelayMin}dk` : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              En Uzun
            </p>
            <p className="font-mono font-bold text-sm tabular-nums">
              {delayRec.bestDelayMin > 0 ? `${delayRec.bestDelayMin}dk` : '—'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {weeklyDelays.map((w) => {
            const barH =
              w.avgMinutes > 0
                ? Math.max(8, (w.avgMinutes / maxWeeklyAvg) * 60)
                : 4;
            return (
              <div
                key={w.weekLabel}
                className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] p-2 flex flex-col items-center justify-end h-28"
              >
                <span className="text-[10px] font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300 mb-1">
                  {w.avgMinutes > 0 ? `${w.avgMinutes}dk` : '—'}
                </span>
                <div className="w-6 bg-[#E5DCF8] dark:bg-[#3B2970] rounded-t-lg h-[60px] flex items-end overflow-hidden">
                  <div
                    className="w-full bg-[#4D22B3] rounded-t-lg transition-all"
                    style={{height: `${barH}px`}}
                  />
                </div>
                <span className="text-[10px] font-semibold mt-1">
                  {w.weekLabel}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          {delayRec.rationale} Süre artışı üst güvenlik sınırı olan{' '}
          <strong>{MAX_DELAY_MINUTES} dk</strong> ile sınırlıdır; klinik
          uygulamalarda uzman onayı önerilir.
        </p>
      </div>

      {latestWaveSession && latestWaveSession.wavePoints && (
        <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Son Dürtü Dalgası Eğrisi
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {formatTurkishDate(latestWaveSession.dateKey)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Dürtünün müdahale olmadan kendiliğinden yükselip sönümlenme seyri:
          </p>
          <div className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] p-2.5">
            <UrgeWaveSvg points={latestWaveSession.wavePoints} />
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Tamamlanan Oturumlar
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {sessions.length} oturum
          </span>
        </div>

        {recentSessions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Henüz tamamlanmış bir baş etme oturumu yok.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {recentSessions.map((ses) => (
              <div key={ses.id} className="py-2.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">
                      {TOOL_NAMES[ses.tool]}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <span>{formatTurkishDate(ses.dateKey)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTime(ses.timestamp)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 font-mono">
                        <Clock className="w-3 h-3" />
                        {ses.durationSec}sn
                      </span>
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="text-xs font-bold text-[#4D22B3] dark:text-violet-300">
                      {ses.anxietyBefore} → {ses.anxietyAfter}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Fark: {ses.delta >= 0 ? `-${ses.delta}` : `+${-ses.delta}`}
                    </p>
                  </div>
                </div>
                {ses.wavePoints && ses.wavePoints.length >= 2 && (
                  <div className="rounded-xl bg-[#FAF8FE] dark:bg-[#2A1B54] px-2 py-1.5">
                    <UrgeWaveSvg points={ses.wavePoints} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

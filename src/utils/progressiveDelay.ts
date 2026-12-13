import type {CopingSession} from '../types/uyanik';
import {toDateKey} from './storage';

export const MAX_DELAY_MINUTES = 15;
const DELAY_STEPS = [3, 5, 7, 9, 11, 13, 15];

export interface ProgressiveDelayRecommendation {
  recommendedMin: number;
  options: number[];
  completedDelayCount: number;
  averageDelayMin: number;
  bestDelayMin: number;
  isAtCap: boolean;
  rationale: string;
}

export interface WeeklyDelayStat {
  weekLabel: string;
  rangeLabel: string;
  avgMinutes: number;
  sessionCount: number;
}

export function computeProgressiveDelayRecommendation(
  sessions: CopingSession[],
): ProgressiveDelayRecommendation {
  const delaySessions = sessions.filter((s) => s.tool === 'delay');
  const successful = delaySessions.filter(
    (s) => s.durationSec >= 150 && s.anxietyAfter <= s.anxietyBefore + 1,
  );
  const completedCount = successful.length;

  const avgMin =
    delaySessions.length > 0
      ? Math.round(
          (delaySessions.reduce((acc, s) => acc + s.durationSec / 60, 0) /
            delaySessions.length) *
            10,
        ) / 10
      : 0;
  const bestMin =
    delaySessions.length > 0
      ? Math.round(
          Math.max(...delaySessions.map((s) => s.durationSec / 60)) * 10,
        ) / 10
      : 0;

  // Step up gradually every 2 successful delay sessions, capped safely at 15 min
  const stepIndex = Math.min(
    DELAY_STEPS.length - 1,
    Math.floor(completedCount / 2),
  );
  const recommendedMin = DELAY_STEPS[stepIndex];
  const isAtCap = recommendedMin >= MAX_DELAY_MINUTES;

  // Provide 3 contextual choices around the recommendation
  const lower = Math.max(3, recommendedMin - 2);
  const higher = Math.min(MAX_DELAY_MINUTES, recommendedMin + 2);
  const optionSet = new Set<number>([lower, recommendedMin, higher]);
  if (optionSet.size < 3) {
    optionSet.add(3);
    optionSet.add(5);
    optionSet.add(7);
  }
  const options = Array.from(optionSet)
    .sort((a, b) => a - b)
    .slice(0, 3);

  const rationale =
    completedCount === 0
      ? 'İlk adım için 3 dakikalık kısa ve güvenli bekleme öneriliyor.'
      : isAtCap
        ? `${completedCount} başarılı erteleme tamamladınız. Üst güvenlik sınırı ${MAX_DELAY_MINUTES} dk’dır; daha uzun süreler için uzman onayı önerilir.`
        : `${completedCount} başarılı erteleme kaydınıza göre bir sonraki adım kademeli olarak ${recommendedMin} dk olarak önerildi (üst sınır: ${MAX_DELAY_MINUTES} dk).`;

  return {
    recommendedMin,
    options,
    completedDelayCount: completedCount,
    averageDelayMin: avgMin,
    bestDelayMin: bestMin,
    isAtCap,
    rationale,
  };
}

export function computeWeeklyDelayAverages(
  sessions: CopingSession[],
  weeks = 4,
): WeeklyDelayStat[] {
  const delaySessions = sessions.filter((s) => s.tool === 'delay');
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  const result: WeeklyDelayStat[] = [];

  for (let w = weeks - 1; w >= 0; w--) {
    const endMs = now.getTime() - w * 7 * 86400000;
    const startMs = endMs - 7 * 86400000 + 1;
    const inWeek = delaySessions.filter(
      (s) => s.timestamp >= startMs && s.timestamp <= endMs,
    );
    const avgMinutes =
      inWeek.length > 0
        ? Math.round(
            (inWeek.reduce((acc, s) => acc + s.durationSec / 60, 0) /
              inWeek.length) *
              10,
          ) / 10
        : 0;
    const startDate = new Date(startMs);
    const endDate = new Date(endMs);
    const weekLabel = w === 0 ? 'Bu Hafta' : `${w}H Önce`;
    const rangeLabel = `${toDateKey(startDate).slice(5)}–${toDateKey(endDate).slice(5)}`;
    result.push({
      weekLabel,
      rangeLabel,
      avgMinutes,
      sessionCount: inWeek.length,
    });
  }

  return result;
}

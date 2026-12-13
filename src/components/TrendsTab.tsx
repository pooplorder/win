import React, {useMemo, useState} from 'react';
import {AlertCircle, Bell, Cpu, Grid3X3, Loader2, Sparkles} from 'lucide-react';
import type {JournalEntry, PatternReport} from '../types/uyanik';
import {resolveApiUrl} from '../utils/api';
import {
  DAY_LABELS_TR,
  HOUR_BUCKETS,
  trainAndEvaluateRiskModel,
} from '../utils/riskModel';

interface TrendsTabProps {
  entries: JournalEntry[];
  patternReport: PatternReport | null;
  riskHourAlertsEnabled?: boolean;
  onToggleRiskHourAlerts?: () => void;
  onSavePatternReport: (report: PatternReport) => void;
}

const TIME_BUCKETS = [
  {label: 'Gece', range: '00-05', min: 0, max: 5},
  {label: 'Sabah', range: '06-11', min: 6, max: 11},
  {label: 'Öğle', range: '12-17', min: 12, max: 17},
  {label: 'Akşam', range: '18-23', min: 18, max: 23},
];

export const TrendsTab: React.FC<TrendsTabProps> = ({
  entries,
  patternReport,
  riskHourAlertsEnabled = false,
  onToggleRiskHourAlerts,
  onSavePatternReport,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCell, setSelectedCell] = useState<{
    dayIdx: number;
    bucketIdx: number;
  } | null>(null);

  const riskModel = useMemo(
    () => trainAndEvaluateRiskModel(entries),
    [entries],
  );

  const bucketStats = useMemo(() => {
    return TIME_BUCKETS.map((b) => {
      const matched = entries.filter((e) => {
        const h = new Date(e.timestamp).getHours();
        return h >= b.min && h <= b.max;
      });
      const avg =
        matched.length > 0
          ? matched.reduce((acc, e) => acc + e.anxietyBefore, 0) /
            matched.length
          : 0;
      const reassuranceCount = matched.filter(
        (e) => e.actionTaken === 'reassurance_sought',
      ).length;
      return {
        ...b,
        count: matched.length,
        avgAnxiety: Math.round(avg * 10) / 10,
        reassuranceCount,
      };
    });
  }, [entries]);

  const behavioralMetrics = useMemo(() => {
    const total = entries.length;
    const sought = entries.filter(
      (e) => e.actionTaken === 'reassurance_sought',
    ).length;
    const avoided = entries.filter((e) => e.actionTaken === 'avoided').length;
    const mentalRitual = entries.filter(
      (e) => e.actionTaken === 'mental_ritual',
    ).length;
    const delayed = entries.filter(
      (e) => e.actionTaken === 'delayed' || e.actionTaken === 'resisted',
    ).length;
    const pct = total > 0 ? Math.round((sought / total) * 100) : 0;

    const avoidedMap = new Map<string, number>();
    for (const e of entries) {
      const sit = e.avoidedSituation?.trim();
      if (e.actionTaken === 'avoided' && sit) {
        avoidedMap.set(sit, (avoidedMap.get(sit) || 0) + 1);
      }
    }
    const topAvoided = Array.from(avoidedMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const patternMap = new Map<string, number>();
    for (const e of entries) {
      for (const p of e.offlinePatterns || []) {
        patternMap.set(p.label, (patternMap.get(p.label) || 0) + 1);
      }
    }
    const topPatterns = Array.from(patternMap.entries()).sort(
      (a, b) => b[1] - a[1],
    );

    return {
      total,
      sought,
      avoided,
      mentalRitual,
      delayed,
      pct,
      topAvoided,
      topPatterns,
    };
  }, [entries]);

  const handleAnalyzePatterns = async () => {
    if (entries.length < 2) return;
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const payload = entries.slice(-30).map((e) => ({
        dateKey: e.dateKey,
        hour: new Date(e.timestamp).getHours(),
        anxietyBefore: e.anxietyBefore,
        theme: e.aiAnalysis?.theme ?? 'Genel',
        actionTaken: e.actionTaken,
        thoughtSnippet: e.thoughtText.slice(0, 120),
      }));

      const res = await fetch(resolveApiUrl('/api/patterns'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({entries: payload}),
      });
      const data = (await res.json()) as {
        latencyMs?: number;
        patternReport?: Omit<PatternReport, 'latencyMs' | 'generatedAt'>;
        message?: string;
      };
      if (!res.ok || !data.patternReport) {
        setErrorMsg(
          data.message || 'Örüntü analizi şu an tamamlanamadı.',
        );
        return;
      }
      onSavePatternReport({
        ...data.patternReport,
        latencyMs: data.latencyMs ?? 0,
        generatedAt: Date.now(),
      });
    } catch {
      setErrorMsg('Sunucuya bağlanılamadı.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-3">
      {/* Reassurance, Avoidance & Mental Ritual Tracking */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Güvence, Kaçınma ve Zihinsel Ritüel Takibi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Görünür ve zihinsel kompulsiyon tepkilerinin dağılımı
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Güvence Arama
            </p>
            <p className="mt-1 text-lg font-mono font-bold tabular-nums text-amber-600 dark:text-amber-300">
              {behavioralMetrics.sought}{' '}
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                (%{behavioralMetrics.pct})
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Erteleme / Direnç
            </p>
            <p className="mt-1 text-lg font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300">
              {behavioralMetrics.delayed}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Kaçındım
            </p>
            <p className="mt-1 text-lg font-mono font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
              {behavioralMetrics.avoided}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Zihinsel Ritüel (Sayma / Tekrar)
            </p>
            <p className="mt-1 text-lg font-mono font-bold tabular-nums text-rose-700 dark:text-rose-300">
              {behavioralMetrics.mentalRitual}
            </p>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Güvence Aramanın Saat Dilimleri
          </p>
          <div className="grid grid-cols-4 gap-2">
            {bucketStats.map((b) => (
              <div
                key={`r_${b.label}`}
                className="rounded-xl bg-[#FAF8FE] dark:bg-[#2A1B54] px-2 py-2 text-center"
              >
                <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  {b.label}
                </p>
                <p className="text-sm font-mono font-bold text-amber-600 dark:text-amber-300 tabular-nums mt-0.5">
                  {b.reassuranceCount}
                </p>
                <p className="text-[9px] text-slate-400">{b.range}</p>
              </div>
            ))}
          </div>
        </div>

        {behavioralMetrics.topAvoided.length > 0 && (
          <div className="border-t border-slate-100 dark:border-white/10 pt-2.5 space-y-1.5">
            <p className="text-[11px] font-bold text-[#241152] dark:text-violet-200">
              En Çok Kaçınılan Durumlar
            </p>
            {behavioralMetrics.topAvoided.map(([situation, count]) => (
              <div
                key={situation}
                className="rounded-xl bg-[#FAF8FE] dark:bg-[#2A1B54] px-3 py-2 flex items-center justify-between text-xs gap-2"
              >
                <span className="truncate">{situation}</span>
                <span className="font-mono font-bold text-[#4D22B3] dark:text-violet-300 shrink-0 tabular-nums">
                  {count} kez
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Offline Turkish Cognitive Pattern Summary */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div>
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Türkçe Düşünce Kalıbı Dağılımı (Çevrimdışı)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            İnternet veya AI olmadan kural tabanlı işaretlenen kalıplar (uzman
            incelemesi önerilir)
          </p>
        </div>
        {behavioralMetrics.topPatterns.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 bg-[#F5F3FA] dark:bg-[#2A1B54] rounded-2xl p-3">
            Henüz otomatik kalıp eşleşmesi bulunamadı.
          </p>
        ) : (
          <div className="space-y-2">
            {behavioralMetrics.topPatterns.map(([label, count]) => {
              const pct = Math.min(
                100,
                Math.round(
                  (count / Math.max(1, behavioralMetrics.total)) * 100,
                ),
              );
              return (
                <div key={label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium truncate pr-2">{label}</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {count} kayıt
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFEAF9] dark:bg-[#2A1B54] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4D22B3]"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Trigger Heatmap (7 Days x 6 Time Buckets) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start gap-2">
          <Grid3X3 className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Tetikleyici Isı Haritası
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Haftanın günleri ve saat dilimlerine göre kaygı yoğunluğu (bir bakışta örüntü)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[260px] space-y-1">
            <div className="grid grid-cols-[34px_repeat(6,1fr)] gap-1 text-[9px] font-mono text-slate-400 text-center">
              <span />
              {HOUR_BUCKETS.map((b) => (
                <span key={b.id}>{b.label.slice(0, 2)}</span>
              ))}
            </div>
            {DAY_LABELS_TR.map((dayLabel, dayIdx) => (
              <div
                key={dayLabel}
                className="grid grid-cols-[34px_repeat(6,1fr)] gap-1 items-center"
              >
                <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  {dayLabel}
                </span>
                {HOUR_BUCKETS.map((b) => {
                  const cell = riskModel.heatmap[dayIdx][b.id];
                  const bgClass =
                    cell.count === 0
                      ? 'bg-[#F2EEF9] dark:bg-[#2A1B54]/60'
                      : cell.avgAnxiety >= 8
                        ? 'bg-rose-600 text-white'
                        : cell.avgAnxiety >= 6
                          ? 'bg-amber-500 text-white'
                          : cell.avgAnxiety >= 4
                            ? 'bg-[#6F42D4] text-white'
                            : 'bg-[#C4B5FD] text-[#241152]';
                  const isSelected =
                    selectedCell?.dayIdx === dayIdx &&
                    selectedCell?.bucketIdx === b.id;
                  return (
                    <button
                      key={`${dayIdx}_${b.id}`}
                      type="button"
                      onClick={() =>
                        setSelectedCell(isSelected ? null : {dayIdx, bucketIdx: b.id})
                      }
                      aria-label={`${dayLabel} ${b.label}: ${cell.count} kayıt`}
                      className={`h-7 rounded-md text-[9px] font-mono font-semibold flex items-center justify-center transition-transform ${bgClass} ${
                        isSelected ? 'ring-2 ring-[#241152] dark:ring-white scale-105' : ''
                      }`}
                    >
                      {cell.count > 0 ? cell.avgAnxiety.toFixed(0) : ''}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
          <span>Düşük</span>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-[#F2EEF9] dark:bg-[#2A1B54]/60" />
            <span className="w-3 h-3 rounded-sm bg-[#C4B5FD]" />
            <span className="w-3 h-3 rounded-sm bg-[#6F42D4]" />
            <span className="w-3 h-3 rounded-sm bg-amber-500" />
            <span className="w-3 h-3 rounded-sm bg-rose-600" />
          </div>
          <span>Yoğun (8–10)</span>
        </div>

        {selectedCell && (() => {
          const cell = riskModel.heatmap[selectedCell.dayIdx][selectedCell.bucketIdx];
          return (
            <div className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] p-2.5 text-xs flex items-center justify-between gap-2">
              <span className="font-semibold text-[#241152] dark:text-violet-200">
                {DAY_LABELS_TR[cell.dayIdx]} · {HOUR_BUCKETS[cell.bucketIdx].label}
              </span>
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                {cell.count > 0
                  ? `${cell.count} kayıt · Ort ${cell.avgAnxiety}/10 · Risk %${Math.round(cell.riskProb * 100)}`
                  : 'Kayıt yok'}
              </span>
            </div>
          );
        })()}
      </div>

      {/* On-Device ML Risk Hour Prediction (Naive Bayes) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start gap-2">
          <Cpu className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Cihaz İçi Risk Saati Tahmini
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {riskModel.modelType} · İnternet ve sunucu gerekmez
            </p>
          </div>
        </div>

        {!riskModel.sufficientData ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 bg-[#F5F3FA] dark:bg-[#2A1B54] rounded-2xl p-3">
            Yerel Naive Bayes modelinin doğruluk ve ROC-AUC metriklerini hesaplaması
            için en az 6 kayıt gereklidir (mevcut: {riskModel.sampleCount}).
          </p>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Doğruluk
                </p>
                <p className="font-mono font-bold text-sm tabular-nums text-[#4D22B3] dark:text-violet-300">
                  {riskModel.accuracy !== null ? `%${riskModel.accuracy}` : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  ROC-AUC
                </p>
                <p className="font-mono font-bold text-sm tabular-nums">
                  {riskModel.auc !== null ? riskModel.auc.toFixed(2) : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Örneklem
                </p>
                <p className="font-mono font-bold text-sm tabular-nums">
                  {riskModel.sampleCount}
                </p>
              </div>
            </div>

            {riskModel.topWindows.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Hazırlıklı Olunabilecek Saat Dilimleri
                </p>
                {riskModel.topWindows.map((win) => (
                  <div
                    key={`${win.dayIdx}_${win.bucketIdx}`}
                    className="rounded-xl bg-[#FAF8FE] dark:bg-[#2A1B54] px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium">
                      {win.dayLabel} · {win.bucketLabel}
                    </span>
                    <span className="font-mono font-bold text-[#4D22B3] dark:text-violet-300 tabular-nums">
                      %{win.probability} ({win.historicalCount} kayıt)
                    </span>
                  </div>
                ))}
              </div>
            )}

            {onToggleRiskHourAlerts && (
              <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-start gap-2">
                  <Bell className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-snug text-slate-700 dark:text-slate-200">
                    &ldquo;Bu saatlerde hazırlıklı olmak ister misin?&rdquo;
                    yumuşak hatırlatıcısı (isteğe bağlı)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleRiskHourAlerts}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold shrink-0 transition-colors ${
                    riskHourAlertsEnabled
                      ? 'bg-[#4D22B3] text-white'
                      : 'bg-white dark:bg-[#1E133B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                  }`}
                >
                  {riskHourAlertsEnabled ? 'Açık' : 'Kapalı'}
                </button>
              </div>
            )}

            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
              <strong>Hassasiyet Notu:</strong> Tahminler geçmiş kayıtların
              olasılıksal özetidir (LOO çapraz doğrulama). Bazı kullanıcılarda
              kaygıyı artırabileceğinden uyarılar isteğe bağlı tutulmuştur; klinik
              kullanım için uzman görüşü önerilir.
            </p>
          </div>
        )}
      </div>

      {/* Time-of-Day Density Chart */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Günün Saatlerine Göre Kaygı Eğilimi
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tetikleyicilerin yoğunlaştığı zaman dilimleri
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {bucketStats.map((b) => {
            const barH = Math.max(8, (b.avgAnxiety / 10) * 68);
            return (
              <div
                key={b.label}
                className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5 flex flex-col items-center justify-end h-32"
              >
                <span className="text-[11px] font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300 mb-1">
                  {b.count > 0 ? b.avgAnxiety : '—'}
                </span>
                <div className="w-6 bg-[#E5DCF8] dark:bg-[#3B2970] rounded-t-lg h-[68px] flex items-end overflow-hidden">
                  <div
                    className="w-full bg-[#4D22B3] rounded-t-lg transition-all"
                    style={{height: b.count > 0 ? `${barH}px` : '4px'}}
                  />
                </div>
                <span className="text-[11px] font-semibold mt-1.5">
                  {b.label}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {b.count} kayıt
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Pattern & Trend Synthesis */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Yapay Zekâ Örüntü Analizi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tekrarlayan temalar ve güvencesiz strateji
            </p>
          </div>
          <button
            type="button"
            disabled={entries.length < 2 || isLoading}
            onClick={handleAnalyzePatterns}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#4D22B3] disabled:opacity-45 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>Analiz Et</span>
          </button>
        </div>

        {entries.length < 2 && (
          <p className="text-xs text-slate-500 dark:text-slate-400 bg-[#F5F3FA] dark:bg-[#2A1B54] rounded-2xl p-3">
            Zaman serisi örüntü analizi için en az 2 düşünce kaydı ekleyin.
          </p>
        )}

        {errorMsg && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {patternReport && (
          <div className="space-y-2.5 text-xs border-t border-slate-100 dark:border-white/10 pt-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[#4D22B3] dark:text-violet-300">
                Baskın Temalar:
              </span>
              <span>{patternReport.dominantThemes.join(' · ')}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {patternReport.latencyMs} ms
              </span>
            </div>
            <p className="leading-relaxed">
              <strong>Yoğun Zaman Dilimi:</strong>{' '}
              {patternReport.peakTimeWindow}
            </p>
            <p className="leading-relaxed">
              {patternReport.behavioralInsight}
            </p>
            <p className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 leading-relaxed">
              <strong className="font-semibold">Farkındalık Stratejisi:</strong>{' '}
              {patternReport.nonReassuranceStrategy}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              <strong>TÜBİTAK Bulgular Özeti:</strong>{' '}
              {patternReport.tubitakFindingsNote}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

import React, {useMemo, useState} from 'react';
import {Printer, X} from 'lucide-react';
import type {UyanikState} from '../types/uyanik';
import {
  computeStudyDays,
  formatTurkishDate,
  getEffectiveParticipantCode,
  toDateKey,
} from '../utils/storage';

interface TherapistReportModalProps {
  open: boolean;
  state: UyanikState;
  onClose: () => void;
}

export const TherapistReportModal: React.FC<TherapistReportModalProps> = ({
  open,
  state,
  onClose,
}) => {
  const [daysWindow, setDaysWindow] = useState<14 | 30>(14);
  const effectiveCode = getEffectiveParticipantCode(state);
  const studyDays = computeStudyDays(state.researchConfig.studyStartDateKey);

  const summary = useMemo(() => {
    const cutoff = Date.now() - daysWindow * 86400000;
    const entries = state.entries.filter((e) => e.timestamp >= cutoff);
    const sessions = state.sessions.filter((s) => s.timestamp >= cutoff);
    const obsLogs = state.obsessionLogs.filter((l) => l.timestamp >= cutoff);

    const avgEntryAnxiety =
      entries.length > 0
        ? (
            entries.reduce((acc, e) => acc + e.anxietyBefore, 0) /
            entries.length
          ).toFixed(1)
        : '—';

    const avgPre =
      sessions.length > 0
        ? (
            sessions.reduce((acc, s) => acc + s.anxietyBefore, 0) /
            sessions.length
          ).toFixed(1)
        : '—';
    const avgPost =
      sessions.length > 0
        ? (
            sessions.reduce((acc, s) => acc + s.anxietyAfter, 0) /
            sessions.length
          ).toFixed(1)
        : '—';

    const reassuranceCount = entries.filter(
      (e) => e.actionTaken === 'reassurance_sought',
    ).length;
    const avoidedCount = entries.filter(
      (e) => e.actionTaken === 'avoided',
    ).length;
    const mentalRitualCount = entries.filter(
      (e) => e.actionTaken === 'mental_ritual',
    ).length;
    const delayedOrResisted = entries.filter(
      (e) => e.actionTaken === 'delayed' || e.actionTaken === 'resisted',
    ).length;

    const themeMap = new Map<string, number>();
    const patternMap = new Map<string, number>();
    for (const e of entries) {
      const t = e.aiAnalysis?.theme || 'Etiketlenmedi';
      themeMap.set(t, (themeMap.get(t) || 0) + 1);
      for (const p of e.offlinePatterns || []) {
        patternMap.set(p.label, (patternMap.get(p.label) || 0) + 1);
      }
    }
    const themes = Array.from(themeMap.entries()).sort((a, b) => b[1] - a[1]);
    const patterns = Array.from(patternMap.entries()).sort(
      (a, b) => b[1] - a[1],
    );

    const latestScale =
      state.scaleSubmissions.length > 0
        ? state.scaleSubmissions[state.scaleSubmissions.length - 1]
        : null;

    const totalRitualMin = obsLogs.reduce(
      (acc, l) => acc + l.ritualMinutes,
      0,
    );

    return {
      entries,
      sessions,
      obsLogs,
      totalRitualMin,
      avgEntryAnxiety,
      avgPre,
      avgPost,
      reassuranceCount,
      avoidedCount,
      mentalRitualCount,
      delayedOrResisted,
      themes,
      patterns,
      latestScale,
    };
  }, [state, daysWindow]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto"
    >
      <div className="print-only-sheet w-full max-w-xl rounded-3xl bg-white text-slate-900 p-6 shadow-2xl space-y-4">
        <div className="no-print flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDaysWindow(14)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold ${
                daysWindow === 14
                  ? 'bg-[#4D22B3] text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Son 14 Gün
            </button>
            <button
              type="button"
              onClick={() => setDaysWindow(30)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold ${
                daysWindow === 30
                  ? 'bg-[#4D22B3] text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              Son 30 Gün
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#4D22B3] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>PDF Yazdır / Kaydet</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable 1-Page Clinical Summary */}
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="flex items-start justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#241152]">
                Uyanık — Uzman / Terapist Özet Raporu
              </h2>
              <p className="text-slate-500">
                Kapsam: Son {daysWindow} gün · Rapor Tarihi:{' '}
                {formatTurkishDate(toDateKey(Date.now()))} ·{' '}
                {state.researchConfig.appVersion} (Gün {studyDays})
              </p>
            </div>
            <span className="font-mono font-bold text-slate-700">
              Kod: {effectiveCode}
            </span>
          </div>

          <p className="text-[11px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-600">
            <strong>Klinik Sınır Notu:</strong> Bu belge kullanıcının kendi
            öz-bildirim ve baş etme kayıtlarının özetidir; tek başına tıbbi
            tanı veya klinik değerlendirme yerine geçmez.
          </p>

          <div className="grid grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-slate-200 p-2.5">
              <p className="text-[10px] text-slate-500">Düşünce Kaydı</p>
              <p className="text-base font-mono font-bold mt-0.5">
                {summary.entries.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-2.5">
              <p className="text-[10px] text-slate-500">Ort. Kaygı (1-10)</p>
              <p className="text-base font-mono font-bold mt-0.5">
                {summary.avgEntryAnxiety}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-2.5">
              <p className="text-[10px] text-slate-500">Baş Etme Ön → Son</p>
              <p className="text-base font-mono font-bold mt-0.5">
                {summary.avgPre} → {summary.avgPost}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-2.5">
              <p className="text-[10px] text-slate-500">Erteleme / Güvence</p>
              <p className="text-base font-mono font-bold mt-0.5">
                {summary.delayedOrResisted} / {summary.reassuranceCount}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-200 p-2.5">
              <p className="text-[10px] text-slate-500">Kaçınma Tepkisi</p>
              <p className="text-sm font-mono font-bold mt-0.5">
                {summary.avoidedCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-2.5">
              <p className="text-[10px] text-slate-500">Zihinsel Ritüel</p>
              <p className="text-sm font-mono font-bold mt-0.5">
                {summary.mentalRitualCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-2.5">
              <p className="text-[10px] text-slate-500">
                Obsesyon İzlemi ({summary.obsLogs.length})
              </p>
              <p className="text-sm font-mono font-bold mt-0.5">
                {summary.totalRitualMin} dk ritüel
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-sm text-[#241152] mb-1.5">
              Tetikleyici Tema Dağılımı
            </h3>
            {summary.themes.length === 0 ? (
              <p className="text-slate-500">Seçili dönemde tema kaydı yok.</p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {summary.themes.map(([name, count]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5"
                  >
                    <span>{name}</span>
                    <span className="font-mono font-semibold">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {summary.patterns.length > 0 && (
            <div>
              <h3 className="font-bold text-sm text-[#241152] mb-1">
                İşaretlenen Türkçe Düşünce Kalıpları
              </h3>
              <p className="text-slate-700">
                {summary.patterns
                  .map(([label, cnt]) => `${label} (${cnt})`)
                  .join(' · ')}
              </p>
            </div>
          )}

          {summary.latestScale && (
            <div>
              <h3 className="font-bold text-sm text-[#241152] mb-1">
                Son Öz-Değerlendirme Ölçek Puanı (Araştırma Takibi)
              </h3>
              <p className="text-slate-700">
                Tarih: {formatTurkishDate(summary.latestScale.dateKey)} · Toplam:{' '}
                <strong className="font-mono">
                  {summary.latestScale.totalScore} / 72
                </strong>{' '}
                (Yıkama: {summary.latestScale.subscales.washing}, Kontrol:{' '}
                {summary.latestScale.subscales.checking}, Düzen:{' '}
                {summary.latestScale.subscales.ordering}, Takıntılı Düşünce:{' '}
                {summary.latestScale.subscales.obsessing}, Nötralizasyon:{' '}
                {summary.latestScale.subscales.neutralizing}, Biriktirme:{' '}
                {summary.latestScale.subscales.hoarding})
              </p>
            </div>
          )}

          {state.patternReport && (
            <div>
              <h3 className="font-bold text-sm text-[#241152] mb-1">
                Otomatik Örüntü Gözlemi
              </h3>
              <p className="text-slate-700">
                {state.patternReport.behavioralInsight}{' '}
                {state.patternReport.nonReassuranceStrategy}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

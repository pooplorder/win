import React, {useMemo, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Loader2,
  Printer,
  ShieldCheck,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type {
  BenchmarkSampleResult,
  BenchmarkSummary,
  CopingSession,
  SusSubmission,
  SymptomScaleSubmission,
  UyanikState,
} from '../types/uyanik';
import {resolveApiUrl} from '../utils/api';
import {
  calculateOciStyleSubscales,
  calculateSusScore,
  computeStudyDays,
  exportAnonymizedCsv,
  exportAnonymizedJson,
  formatTurkishDate,
  getEffectiveParticipantCode,
  toDateKey,
  triggerDownload,
} from '../utils/storage';
import {computeWeeklyDelayAverages} from '../utils/progressiveDelay';
import {UrgeWaveSvg} from './CopingSheet';

interface StatsTabProps {
  state: UyanikState;
  onAddSusSubmission: (sub: SusSubmission) => void;
  onAddScaleSubmission: (sub: SymptomScaleSubmission) => void;
  onAddBenchmarkResult: (summary: BenchmarkSummary) => void;
  onOpenTherapistPdf: () => void;
}

const SUS_QUESTIONS_TR = [
  'Bu uygulamayı sık sık kullanmak isterdim.',
  'Uygulamayı gereksiz yere karmaşık buldum.',
  'Uygulamanın kullanımının kolay olduğunu düşündüm.',
  'Bu uygulamayı kullanabilmek için teknik bir desteğe ihtiyaç duyacağımı düşünüyorum.',
  'Uygulamadaki çeşitli işlevlerin birbiriyle iyi bütünleştiğini gördüm.',
  'Uygulamada çok fazla tutarsızlık olduğunu düşündüm.',
  'Çoğu insanın bu uygulamayı kullanmayı çok çabuk öğreneceğini tahmin ediyorum.',
  'Uygulamayı kullanmayı oldukça zahmetli/hantal buldum.',
  'Uygulamayı kullanırken kendimi çok güvende hissettim.',
  'Bu uygulamayı kullanmaya başlamadan önce çok şey öğrenmem gerekti.',
];

// 18-item self-tracking inventory structure (6 subscales x 3 items, 0..4)
const SCALE_ITEMS_TR = [
  'Gerek duymadığım nesneleri biriktirdiğim için alanım daralıyor.',
  'Kapıyı, ocağı veya muslukları gerekenden fazla kez kontrol ederim.',
  'Eşyaların tam belirli bir düzende olmaması beni huzursuz eder.',
  'Sayıları sayma veya zihinsel tekrar yapma zorunluluğu hissederim.',
  'Kirlenme veya mikrop bulaşması düşüncesiyle ellerimi sık yıkarım.',
  'Aklıma gelen istenmeyen düşünceleri zihnimden atmakta zorlanırım.',
  'Eski eşyaları atmakta aşırı zorlanırım.',
  'Kilit veya fişleri tekrar tekrar kontrol etmekten kendimi alamam.',
  'Eşyalar simetrik veya hizalı olmadığında rahatsızlık duyarım.',
  'Bazı sayıları uğurlu ya da uğursuz hissedip tekrarlarım.',
  'Kirlenmiş olabileceğim şüphesiyle temizlik ritüeli yaparım.',
  'İstem dışı gelen nahoş düşünceler beni yoğun biçimde kaygılandırır.',
  'İşime yaramayacağını bilsem de nesneleri saklamaya devam ederim.',
  'Bir işi doğru yapıp yapmadığımdan emin olmak için tekrarlarım.',
  'Başkalarının eşyalarımın yerini değiştirmesinden aşırı rahatsız olurum.',
  'Kötü bir düşünceyi iyi bir düşünceyle zihnimde nötrlemeye çalışırım.',
  'Nesnelere dokunduktan sonra temizlenme ihtiyacı duyarım.',
  'Zihnimden geçen uygunsuz düşünceler yüzünden kendimi suçlarım.',
];

const SAMPLE_EXPERT_DATASET = `Kapı koluna dokunduktan sonra ellerimi üç kez yıkama ihtiyacı hissettim.;Bulaşma ve Temizlik
Evden çıkarken ocağı gerçekten kapatıp kapatmadığımdan emin olamıyorum.;Kontrol ve Şüphe
Masadaki kalemlerin paralel durmaması dikkatimi dağıtıyor ve düzeltiyorum.;Düzen ve Simetri
Sevdiğim birine istemeden zarar vereceğim düşüncesi aklıma gelip duruyor.;Zarar / İstem Dışı Düşünce
Bir şeyleri yanlış anladıysam diye aynı soruyu zihnimde defalarca döndürüyorum.;Ruminasyon
Umumi tuvalet kapısına dokununca kıyafetlerim tamamen kirlenmiş gibi geliyor.;Bulaşma ve Temizlik
Ütünün fişini çektiğimi bildiğim halde geri dönüp fotoğrafını çektim.;Kontrol ve Şüphe
Kitaplıktaki kitapları boy sırasına göre dizmeden uyuyamıyorum.;Düzen ve Simetri
Aklıma gelen ani küfür veya zarar düşüncesi yüzünden kötü biri miyim diye korkuyorum.;Zarar / İstem Dışı Düşünce
Acaba geçen hafta yanlış bir söz mü söyledim diye saatlerce analiz ediyorum.;Ruminasyon
Poşetler yere değdiği için içindeki tüm ürünleri silmek zorunda hissettim.;Bulaşma ve Temizlik
Arabanın el frenini çektiğimden emin olamadığım için iki kez geri döndüm.;Kontrol ve Şüphe`;

const TOOL_SHORT: Record<CopingSession['tool'], string> = {
  breathing: 'Nefes',
  grounding: 'Dikkat',
  delay: 'Erteleme',
};

function parseDatasetLines(
  raw: string,
): Array<{text: string; expectedTheme: string}> {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed) as Array<Record<string, unknown>>;
      return arr
        .map((item) => ({
          text: String(item.text || item.cumle || '').trim(),
          expectedTheme: String(
            item.expectedTheme || item.tema || item.label || '',
          ).trim(),
        }))
        .filter((r) => r.text.length >= 3 && r.expectedTheme.length >= 2);
    } catch {
      return [];
    }
  }
  return trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const sep = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
      const parts = line.split(sep);
      if (parts.length < 2) return null;
      const expectedTheme = parts[parts.length - 1].trim();
      const text = parts.slice(0, parts.length - 1).join(sep).trim();
      if (text.length < 3 || !expectedTheme) return null;
      return {text, expectedTheme};
    })
    .filter((x): x is {text: string; expectedTheme: string} => x !== null);
}

function normalizeTheme(label: string): string {
  return label.trim().toLowerCase();
}

export const StatsTab: React.FC<StatsTabProps> = ({
  state,
  onAddSusSubmission,
  onAddScaleSubmission,
  onAddBenchmarkResult,
  onOpenTherapistPdf,
}) => {
  const {
    entries,
    sessions,
    susSubmissions,
    scaleSubmissions,
    benchmarkHistory,
    obsessionLogs,
    valueSteps,
    researchConfig,
  } = state;
  const effectiveCode = getEffectiveParticipantCode(state);
  const studyDays = computeStudyDays(researchConfig.studyStartDateKey);

  const [susAnswers, setSusAnswers] = useState<number[]>(Array(10).fill(3));
  const [showSusForm, setShowSusForm] = useState(false);
  const [susSavedMsg, setSusSavedMsg] = useState<string | null>(null);

  // Research Symptom Scale state
  const [showScaleForm, setShowScaleForm] = useState(false);
  const [scaleAnswers, setScaleAnswers] = useState<number[]>(Array(18).fill(0));
  const [scaleSavedMsg, setScaleSavedMsg] = useState<string | null>(null);

  // Benchmark / F1 Evaluation state
  const [showBenchmark, setShowBenchmark] = useState(false);
  const [datasetText, setDatasetText] = useState('');
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [benchmarkProgress, setBenchmarkProgress] = useState('');
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const avgBefore =
      sessions.length > 0
        ? sessions.reduce((acc, s) => acc + s.anxietyBefore, 0) /
          sessions.length
        : 0;
    const avgAfter =
      sessions.length > 0
        ? sessions.reduce((acc, s) => acc + s.anxietyAfter, 0) /
          sessions.length
        : 0;
    const avgDelta = avgBefore - avgAfter;

    const latencyEntries = entries.filter(
      (e) => typeof e.aiLatencyMs === 'number',
    );
    const avgLatency =
      latencyEntries.length > 0
        ? Math.round(
            latencyEntries.reduce((acc, e) => acc + (e.aiLatencyMs || 0), 0) /
              latencyEntries.length,
          )
        : 0;

    const nonPerformedCount = entries.filter(
      (e) =>
        e.actionTaken === 'delayed' ||
        e.actionTaken === 'resisted' ||
        e.actionTaken === 'observing',
    ).length;
    const delayRate =
      entries.length > 0
        ? Math.round((nonPerformedCount / entries.length) * 100)
        : 0;

    const reassuranceSafeCount = entries.filter(
      (e) => e.aiAnalysis?.reassuranceAvoided,
    ).length;
    const aiVerifiedRate =
      latencyEntries.length > 0
        ? Math.round((reassuranceSafeCount / latencyEntries.length) * 100)
        : 0;

    const themeCounts = new Map<string, number>();
    for (const e of entries) {
      const t = e.aiAnalysis?.theme || 'Etiketlenmedi';
      themeCounts.set(t, (themeCounts.get(t) || 0) + 1);
    }
    const themes = Array.from(themeCounts.entries()).sort((a, b) => b[1] - a[1]);

    const avgSus =
      susSubmissions.length > 0
        ? Math.round(
            (susSubmissions.reduce((acc, s) => acc + s.score, 0) /
              susSubmissions.length) *
              10,
          ) / 10
        : null;

    return {
      avgBefore,
      avgAfter,
      avgDelta,
      avgLatency,
      delayRate,
      aiVerifiedRate,
      aiCallCount: latencyEntries.length,
      themes,
      avgSus,
    };
  }, [entries, sessions, susSubmissions]);

  const recentSessions = useMemo(() => sessions.slice(-6), [sessions]);
  const latestWaveSession = useMemo(
    () =>
      [...sessions]
        .reverse()
        .find((s) => s.wavePoints && s.wavePoints.length >= 2) || null,
    [sessions],
  );
  const latestBenchmark =
    benchmarkHistory.length > 0
      ? benchmarkHistory[benchmarkHistory.length - 1]
      : null;

  const weeklyNonReassurance = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000;
    const weeklyEntries = entries.filter((e) => e.timestamp >= weekAgo);
    const weeklySessions = sessions.filter(
      (s) => s.tool === 'delay' && s.timestamp >= weekAgo,
    );
    const waitedWithoutReassurance =
      weeklyEntries.filter(
        (e) =>
          e.actionTaken === 'delayed' ||
          e.actionTaken === 'resisted' ||
          e.actionTaken === 'observing',
      ).length + weeklySessions.length;
    const aiFilterCaughtCount = weeklyEntries.filter(
      (e) => e.aiAnalysis?.reassuranceFilterTriggered,
    ).length;
    const aiReassuranceAvoidedCount = weeklyEntries.filter(
      (e) => e.aiAnalysis?.reassuranceAvoided,
    ).length;
    return {
      waitedWithoutReassurance,
      aiFilterCaughtCount,
      aiReassuranceAvoidedCount,
      weeklyEntryCount: weeklyEntries.length,
    };
  }, [entries, sessions]);

  const weeklyDelays = useMemo(
    () => computeWeeklyDelayAverages(sessions, 4),
    [sessions],
  );
  const maxWeeklyDelay = Math.max(5, ...weeklyDelays.map((w) => w.avgMinutes));

  const handleSusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const score = calculateSusScore(susAnswers);
    onAddSusSubmission({
      id: `sus_${Date.now()}`,
      participantCode: effectiveCode,
      timestamp: Date.now(),
      answers: [...susAnswers],
      score,
    });
    setShowSusForm(false);
    setSusSavedMsg(`SUS puanı kaydedildi: ${score} / 100`);
  };

  const handleScaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalScore = scaleAnswers.reduce((acc, v) => acc + v, 0);
    const subscales = calculateOciStyleSubscales(scaleAnswers);
    const now = Date.now();
    onAddScaleSubmission({
      id: `scl_${now}`,
      participantCode: effectiveCode,
      timestamp: now,
      dateKey: toDateKey(now),
      answers: [...scaleAnswers],
      totalScore,
      subscales,
    });
    setShowScaleForm(false);
    setScaleSavedMsg(
      `Öz-takip ölçeği kaydedildi (${totalScore}/72). Bu sonuç tanı değildir.`,
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDatasetText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleRunBenchmark = async () => {
    const parsed = parseDatasetLines(datasetText);
    if (parsed.length === 0) {
      setBenchmarkError(
        'Geçerli satır bulunamadı. Biçim: "cümle;uzman_teması" veya JSON dizisi.',
      );
      return;
    }
    setBenchmarkError(null);
    setBenchmarkRunning(true);

    const allResults: BenchmarkSampleResult[] = [];
    const batchLatencies: number[] = [];
    const batchSize = 20;

    try {
      for (let i = 0; i < parsed.length; i += batchSize) {
        const slice = parsed.slice(i, i + batchSize);
        setBenchmarkProgress(
          `${Math.min(i + slice.length, parsed.length)} / ${parsed.length} örnek değerlendiriliyor...`,
        );

        const res = await fetch(resolveApiUrl('/api/benchmark'), {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            items: slice.map((s) => ({text: s.text})),
          }),
        });
        const data = (await res.json()) as {
          latencyMs?: number;
          results?: Array<{index: number; predictedTheme: string}>;
          message?: string;
        };

        if (!res.ok || !data.results) {
          setBenchmarkError(
            data.message || 'Model doğrulama testi sırasında hata oluştu.',
          );
          setBenchmarkRunning(false);
          setBenchmarkProgress('');
          return;
        }

        const perSampleLatency = Math.round(
          (data.latencyMs || 0) / Math.max(1, slice.length),
        );
        batchLatencies.push(data.latencyMs || 0);

        for (let j = 0; j < slice.length; j++) {
          const found = data.results.find((r) => r.index === j);
          const predicted = found?.predictedTheme?.trim() || 'Diğer';
          const expected = slice[j].expectedTheme;
          const correct =
            normalizeTheme(predicted) === normalizeTheme(expected);
          allResults.push({
            text: slice[j].text,
            expectedTheme: expected,
            predictedTheme: predicted,
            correct,
            latencyMs: perSampleLatency,
          });
        }
      }

      // Compute Accuracy & Macro-F1
      const total = allResults.length;
      const correctCount = allResults.filter((r) => r.correct).length;
      const accuracy = Math.round((correctCount / total) * 1000) / 10;

      const labelSet = Array.from(
        new Set(allResults.map((r) => r.expectedTheme)),
      );
      const perTheme = labelSet.map((theme) => {
        const norm = normalizeTheme(theme);
        let tp = 0;
        let fp = 0;
        let fn = 0;
        for (const r of allResults) {
          const isExp = normalizeTheme(r.expectedTheme) === norm;
          const isPred = normalizeTheme(r.predictedTheme) === norm;
          if (isExp && isPred) tp++;
          else if (!isExp && isPred) fp++;
          else if (isExp && !isPred) fn++;
        }
        const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
        const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
        const f1 =
          precision + recall > 0
            ? (2 * precision * recall) / (precision + recall)
            : 0;
        return {
          theme,
          support: tp + fn,
          precision: Math.round(precision * 1000) / 10,
          recall: Math.round(recall * 1000) / 10,
          f1: Math.round(f1 * 1000) / 10,
        };
      });

      const macroF1 =
        perTheme.length > 0
          ? Math.round(
              (perTheme.reduce((acc, p) => acc + p.f1, 0) / perTheme.length) *
                10,
            ) / 10
          : 0;

      const avgLatencyMs = Math.round(
        batchLatencies.reduce((a, b) => a + b, 0) / Math.max(1, total),
      );

      onAddBenchmarkResult({
        id: `bmk_${Date.now()}`,
        timestamp: Date.now(),
        totalSamples: total,
        accuracy,
        macroF1,
        avgLatencyMs,
        perTheme,
        results: allResults,
      });
      setBenchmarkProgress('');
    } catch {
      setBenchmarkError('Sunucu bağlantısı kesildi.');
    } finally {
      setBenchmarkRunning(false);
    }
  };

  const exportBenchmarkCsv = (summary: BenchmarkSummary) => {
    const rows = [
      'Cumle,Uzman_Etiketi,Model_Tahmini,Dogru_mu,Ortalama_Sure_ms',
      ...summary.results.map(
        (r) =>
          `"${r.text.replace(/"/g, '""')}","${r.expectedTheme}","${r.predictedTheme}",${r.correct ? 1 : 0},${r.latencyMs}`,
      ),
    ];
    triggerDownload(
      `uyanik-model-bulgular-${summary.totalSamples}-ornek.csv`,
      '\uFEFF' + rows.join('\n'),
      'text/csv;charset=utf-8',
    );
  };

  return (
    <div className="space-y-4 pb-3">
      {/* 4 Quantitative KPI Cells + Therapist PDF CTA */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Bilimsel Ölçüm ve İstatistikler
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
              Kod: {effectiveCode} · Gün {studyDays} · {researchConfig.appVersion}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenTherapistPdf}
            className="min-h-[40px] px-3 rounded-xl bg-[#4D22B3] text-white text-[11px] font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Uzman PDF</span>
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ort. Kaygı Değişimi
            </p>
            <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300">
              {sessions.length > 0
                ? metrics.avgDelta >= 0
                  ? `-${metrics.avgDelta.toFixed(1)}`
                  : `+${Math.abs(metrics.avgDelta).toFixed(1)}`
                : '—'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Erteleme / Direnç
            </p>
            <p className="mt-1 text-xl font-mono font-bold tabular-nums">
              {entries.length > 0 ? `%${metrics.delayRate}` : '—'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ort. AI Yanıt Süresi
            </p>
            <p className="mt-1 text-xl font-mono font-bold tabular-nums">
              {metrics.aiCallCount > 0 ? `${metrics.avgLatency} ms` : '—'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Güvencesizlik · Obsesyon/Değer
            </p>
            <p className="mt-1 text-sm font-mono font-bold tabular-nums">
              {metrics.aiCallCount > 0 ? `%${metrics.aiVerifiedRate}` : '—'} ·{' '}
              {obsessionLogs.length}/{valueSteps.length}
            </p>
          </div>
        </div>
      </div>

      {/* Güvencesizlik Panosu (Haftalık Özet) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Güvencesizlik Panosu (Haftalık Özet)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kompulsiyon döngüsünü beslememe ilkesinin sayısal göstergeleri
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
              Bu hafta güvence aramadan beklediğiniz anlar
            </p>
            <p className="mt-1.5 text-2xl font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300">
              {weeklyNonReassurance.waitedWithoutReassurance}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
              AI güvence filtresinin yakaladığı yanıt
            </p>
            <p className="mt-1.5 text-2xl font-mono font-bold tabular-nums text-amber-600 dark:text-amber-300">
              {weeklyNonReassurance.aiFilterCaughtCount}
            </p>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          Bu hafta <strong>{weeklyNonReassurance.aiReassuranceAvoidedCount}</strong>{' '}
          yapay zekâ yanıtı güvence vermeden çerçevelendi (son 7 gün:{' '}
          {weeklyNonReassurance.weeklyEntryCount} kayıt).
        </p>
      </div>

      {/* Haftalık Ortalama Erteleme Süresi (Bulgu Grafiği) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start gap-2">
          <TrendingUp className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Haftalık Ortalama Erteleme Süresi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Son 4 haftada kademeli geciktirme gelişimi (dk)
            </p>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {weeklyDelays.map((w) => {
            const barH =
              w.avgMinutes > 0
                ? Math.max(8, (w.avgMinutes / maxWeeklyDelay) * 60)
                : 4;
            return (
              <div
                key={`stat_${w.weekLabel}`}
                className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] p-2 flex flex-col items-center justify-end h-28"
              >
                <span className="text-[10px] font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300 mb-1">
                  {w.avgMinutes > 0 ? `${w.avgMinutes}dk` : '—'}
                </span>
                <div className="w-6 bg-[#E5DCF8] dark:bg-[#3B2970] rounded-t-lg h-[60px] flex items-end overflow-hidden">
                  <div
                    className="w-full bg-[#4D22B3] rounded-t-lg"
                    style={{height: `${barH}px`}}
                  />
                </div>
                <span className="text-[10px] font-semibold mt-1">
                  {w.weekLabel}
                </span>
                <span className="text-[9px] font-mono text-slate-400">
                  {w.sessionCount} mola
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {latestWaveSession && latestWaveSession.wavePoints && (
        <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Dürtü Dalgası Eğrisi (Mola İçi Kaygı)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                &ldquo;Dürtü dalgadır&rdquo; hipotezinin kullanıcı verisiyle gösterimi
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
              {latestWaveSession.wavePoints.length} nokta
            </span>
          </div>
          <div className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] p-2.5">
            <UrgeWaveSvg points={latestWaveSession.wavePoints} />
          </div>
        </div>
      )}

      {/* Pre / Post Anxiety SVG Chart */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Ön ve Son Kaygı Karşılaştırması
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Baş etme oturumları (1–10 ölçeği)
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {sessions.length} oturum
          </span>
        </div>

        {recentSessions.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 bg-[#F5F3FA] dark:bg-[#2A1B54] rounded-2xl p-3">
            Bir baş etme yöntemi tamamladığınızda ön-son kaygı farkı burada
            çizilecektir.
          </p>
        ) : (
          <div className="mt-3">
            <svg
              viewBox="0 0 320 140"
              className="w-full h-36"
              role="img"
              aria-label="Oturum öncesi ve sonrası kaygı grafiği"
            >
              {[2, 4, 6, 8, 10].map((tick) => {
                const y = 114 - (tick / 10) * 96;
                return (
                  <g key={tick}>
                    <line
                      x1="24"
                      y1={y}
                      x2="312"
                      y2={y}
                      stroke="#EDE9F7"
                      strokeOpacity="0.45"
                      strokeWidth="1"
                    />
                    <text
                      x="6"
                      y={y + 3}
                      fontSize="9"
                      fill="#94A3B8"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {recentSessions.map((ses, idx) => {
                const slotW = 280 / recentSessions.length;
                const cx = 32 + idx * slotW + slotW / 2;
                const hBefore = (ses.anxietyBefore / 10) * 96;
                const hAfter = (ses.anxietyAfter / 10) * 96;
                return (
                  <g key={ses.id}>
                    <rect
                      x={cx - 11}
                      y={114 - hBefore}
                      width="9"
                      height={hBefore}
                      rx="3"
                      fill="#C4B5FD"
                    />
                    <rect
                      x={cx + 2}
                      y={114 - hAfter}
                      width="9"
                      height={hAfter}
                      rx="3"
                      fill="#4D22B3"
                    />
                    <text
                      x={cx}
                      y="132"
                      textAnchor="middle"
                      fontSize="9"
                      fill="#94A3B8"
                    >
                      {TOOL_SHORT[ses.tool]}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 dark:text-slate-300 mt-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C4B5FD]" />
                Ön-Kaygı
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#4D22B3]" />
                Son-Kaygı
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Model Doğruluk, Macro-F1 ve Yanıt Süresi Benchmark Modülü */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Model Doğruluk &amp; F1 Değerlendirmesi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uzman etiketli Türkçe veri setiyle test
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowBenchmark((v) => !v)}
            className="min-h-[40px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold shrink-0"
          >
            {showBenchmark ? 'Gizle' : 'Testi Aç'}
          </button>
        </div>

        {latestBenchmark && (
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Doğruluk
                </p>
                <p className="font-mono font-bold text-sm text-[#4D22B3] dark:text-violet-300 tabular-nums">
                  %{latestBenchmark.accuracy}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Macro-F1
                </p>
                <p className="font-mono font-bold text-sm tabular-nums">
                  %{latestBenchmark.macroF1}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Ort. Süre
                </p>
                <p className="font-mono font-bold text-sm tabular-nums">
                  {latestBenchmark.avgLatencyMs} ms
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-white/10">
              <span>{latestBenchmark.totalSamples} etiketli cümle</span>
              <button
                type="button"
                onClick={() => exportBenchmarkCsv(latestBenchmark)}
                className="font-semibold text-[#4D22B3] dark:text-violet-300"
              >
                Bulgular CSV İndir
              </button>
            </div>
          </div>
        )}

        {showBenchmark && (
          <div className="space-y-2.5 pt-1">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Her satıra <code className="font-mono">cümle;uzman_teması</code>{' '}
              yazın veya CSV/JSON yükleyin (100–200 cümlelik veri setleri
              otomatik paketlenerek test edilir).
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDatasetText(SAMPLE_EXPERT_DATASET)}
                className="min-h-[38px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold"
              >
                Örnek 12 Cümle Yükle
              </button>
              <label className="min-h-[38px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>CSV / JSON Dosyası Seç</span>
                <input
                  type="file"
                  accept=".csv,.txt,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={4}
              value={datasetText}
              onChange={(e) => setDatasetText(e.target.value)}
              placeholder="Cümle;Bulaşma ve Temizlik"
              className="w-full rounded-2xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 p-3 text-[11px] font-mono"
            />

            {benchmarkError && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-2.5 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{benchmarkError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={benchmarkRunning || !datasetText.trim()}
              onClick={handleRunBenchmark}
              className="w-full min-h-[44px] rounded-2xl bg-[#4D22B3] disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-2"
            >
              {benchmarkRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{benchmarkProgress || 'Değerlendiriliyor...'}</span>
                </>
              ) : (
                <span>Doğruluk ve Macro-F1 Testini Çalıştır</span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Scientific Symptom Scale (OCI-R Style Research Tracking, Non-Diagnostic) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Belirti Takip Ölçeği (Araştırma)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {scaleSubmissions.length > 0
                  ? `Son puan: ${scaleSubmissions[scaleSubmissions.length - 1].totalScore} / 72`
                  : '18 maddelik dönemsel öz-izlem'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowScaleForm((v) => !v)}
            className="min-h-[40px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold shrink-0"
          >
            {showScaleForm ? 'Gizle' : 'Ölçeği Aç'}
          </button>
        </div>

        <p className="text-[11px] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 rounded-xl p-2.5 leading-relaxed">
          <strong>Etik Uyarı:</strong> Bu ölçek yalnızca bilimsel araştırma ve
          zaman içi değişim takibi içindir; <strong>tanı koymaz</strong>. Resmi
          çalışmalarda Türkçe geçerlik/güvenirlik izni bulunan standart ölçek
          formları kullanılmalıdır.
        </p>

        {scaleSavedMsg && (
          <p className="text-xs text-[#4D22B3] dark:text-violet-300 font-semibold">
            {scaleSavedMsg}
          </p>
        )}

        {scaleSubmissions.length > 0 && !showScaleForm && (
          <div className="space-y-1.5 text-xs">
            {scaleSubmissions.slice(-3).map((s) => (
              <div
                key={s.id}
                className="rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] px-3 py-2 flex items-center justify-between"
              >
                <span>{formatTurkishDate(s.dateKey)}</span>
                <span className="font-mono font-bold text-[#4D22B3] dark:text-violet-300">
                  {s.totalScore} / 72
                </span>
              </div>
            ))}
          </div>
        )}

        {showScaleForm && (
          <form onSubmit={handleScaleSubmit} className="space-y-2.5 pt-1">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Son 1 ayda sizi ne kadar rahatsız etti? (0: Hiç · 4: Aşırı)
            </p>
            {SCALE_ITEMS_TR.map((q, idx) => (
              <div
                key={q}
                className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] p-3 space-y-2"
              >
                <p className="text-xs leading-snug">
                  <span className="font-mono font-semibold text-[#4D22B3] dark:text-violet-300">
                    {idx + 1}.
                  </span>{' '}
                  {q}
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 1, 2, 3, 4].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setScaleAnswers((prev) =>
                          prev.map((a, i) => (i === idx ? val : a)),
                        )
                      }
                      className={`min-h-[36px] rounded-lg font-mono text-xs font-semibold ${
                        scaleAnswers[idx] === val
                          ? 'bg-[#4D22B3] text-white'
                          : 'bg-white dark:bg-[#1E133B] border border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-2xl bg-[#4D22B3] text-white font-semibold text-xs"
            >
              Ölçek Puanını Kaydet (Tanı Amaçlı Değildir)
            </button>
          </form>
        )}
      </div>

      {/* Theme Distribution */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg">
        <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          Tetikleyici Tema Dağılımı
        </h3>
        {metrics.themes.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Henüz sınıflandırılmış düşünce kaydı yok.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {metrics.themes.map(([themeName, count]) => {
              const pct = Math.round((count / entries.length) * 100);
              return (
                <div key={themeName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium truncate pr-2">
                      {themeName}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {count} ({pct}%)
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

      {/* SUS (System Usability Scale) Test Module */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              SUS Kullanılabilirlik Testi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {susSubmissions.length > 0
                ? `${susSubmissions.length} katılımcı · Ort. Puan: ${metrics.avgSus} / 100`
                : 'Gönüllü katılımcı değerlendirmesi (10 madde)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSusForm((v) => !v)}
            className="min-h-[42px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold shrink-0"
          >
            {showSusForm ? 'Gizle' : 'Anketi Aç'}
          </button>
        </div>

        {susSavedMsg && (
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <span className="font-medium">{susSavedMsg}</span>
          </div>
        )}

        {showSusForm && (
          <form onSubmit={handleSusSubmit} className="space-y-3 pt-1">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              1: Kesinlikle Katılmıyorum · 5: Kesinlikle Katılıyorum
            </p>
            {SUS_QUESTIONS_TR.map((q, idx) => (
              <div
                key={q}
                className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] border border-[#EDE8F7] dark:border-white/10 p-3 space-y-2"
              >
                <p className="text-xs leading-snug">
                  <span className="font-mono font-semibold text-[#4D22B3] dark:text-violet-300">
                    {idx + 1}.
                  </span>{' '}
                  {q}
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setSusAnswers((prev) =>
                          prev.map((a, i) => (i === idx ? val : a)),
                        )
                      }
                      className={`min-h-[38px] rounded-lg font-mono text-xs font-semibold transition-colors ${
                        susAnswers[idx] === val
                          ? 'bg-[#4D22B3] text-white'
                          : 'bg-white dark:bg-[#1E133B] border border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-2xl bg-[#4D22B3] text-white font-semibold text-xs"
            >
              SUS Puanını Hesapla ve Kaydet
            </button>
          </form>
        )}
      </div>

      {/* Anonymized Data Export */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          TÜBİTAK Raporu İçin Anonim Dışa Aktarma
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Ham metinler hariç sayısal kaygı farkları, tema etiketleri, yanıt
          süreleri, ölçek ve SUS puanları dışa aktarılır.
        </p>
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => exportAnonymizedCsv(state)}
            className="min-h-[46px] rounded-2xl bg-[#4D22B3] text-white font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>CSV İndir</span>
          </button>
          <button
            type="button"
            onClick={() => exportAnonymizedJson(state)}
            className="min-h-[46px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#241152] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>JSON İndir</span>
          </button>
        </div>
      </div>
    </div>
  );
};

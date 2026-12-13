import React, {useMemo, useState} from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ActionTaken,
  AiThoughtAnalysis,
  CopingToolId,
  CrisisTier,
  JournalEntry,
} from '../types/uyanik';
import {resolveApiUrl} from '../utils/api';
import {
  assessEthicalCrisisSignal,
  detectSelfHarmOrCrisis,
} from '../utils/crisis';
import {
  ACTION_LABELS,
  formatTime,
  formatTurkishDate,
  toDateKey,
} from '../utils/storage';
import {detectTurkishCognitivePatterns} from '../utils/turkishPatterns';

interface JournalTabProps {
  participantCode: string;
  entries: JournalEntry[];
  todayEntryCount: number;
  softDailyLimit: number;
  anxietyLevel: number;
  onChangeAnxiety: (val: number) => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (id: string) => void;
  onOpenTool: (tool: CopingToolId) => void;
  onTriggerCrisis: (
    reason?: string,
    isSelfHarmUrgent?: boolean,
    tier?: CrisisTier,
  ) => void;
}

const ACTION_OPTIONS: {id: ActionTaken; label: string}[] = [
  {id: 'delayed', label: 'Erteledim'},
  {id: 'observing', label: 'Gözlemliyorum'},
  {id: 'resisted', label: 'Direnç Gösterdim'},
  {id: 'reassurance_sought', label: 'Güvence aradım'},
  {id: 'avoided', label: 'Kaçındım'},
  {id: 'mental_ritual', label: 'Zihinsel ritüel'},
  {id: 'performed', label: 'Fiziksel ritüel'},
];

const TOOL_LABELS: Record<CopingToolId, string> = {
  breathing: 'Nefes Egzersizi',
  grounding: 'Dikkat Kaydırma',
  delay: 'Geciktirme Adımı',
};

export const JournalTab: React.FC<JournalTabProps> = ({
  participantCode,
  entries,
  todayEntryCount,
  softDailyLimit,
  anxietyLevel,
  onChangeAnxiety,
  onSaveEntry,
  onDeleteEntry,
  onOpenTool,
  onTriggerCrisis,
}) => {
  const [thoughtText, setThoughtText] = useState('');
  const [compulsionUrge, setCompulsionUrge] = useState('');
  const [avoidedSituation, setAvoidedSituation] = useState('');
  const [actionTaken, setActionTaken] = useState<ActionTaken>('delayed');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bypassSoftLimit, setBypassSoftLimit] = useState(false);
  const [latestAnalysis, setLatestAnalysis] = useState<{
    analysis: AiThoughtAnalysis;
    latencyMs?: number;
  } | null>(null);

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => b.timestamp - a.timestamp),
    [entries],
  );

  const instantCrisis = useMemo(
    () => detectSelfHarmOrCrisis(`${thoughtText} ${compulsionUrge}`),
    [thoughtText, compulsionUrge],
  );

  const liveAssessment = useMemo(
    () =>
      assessEthicalCrisisSignal({
        text: `${thoughtText} ${compulsionUrge}`,
        anxietyLevel,
      }),
    [thoughtText, compulsionUrge, anxietyLevel],
  );

  const liveOfflinePatterns = useMemo(
    () => detectTurkishCognitivePatterns(thoughtText),
    [thoughtText],
  );

  const softLimitReached =
    todayEntryCount >= softDailyLimit && !bypassSoftLimit;

  const saveLocalOnly = () => {
    const trimmed = thoughtText.trim();
    if (trimmed.length < 3) {
      setErrorMsg('Lütfen en az 3 karakterlik bir düşünce notu yazın.');
      return;
    }
    const now = Date.now();
    onSaveEntry({
      id: `ent_${now}_${Math.random().toString(36).slice(2, 6)}`,
      participantCode,
      timestamp: now,
      dateKey: toDateKey(now),
      anxietyBefore: anxietyLevel,
      thoughtText: trimmed,
      compulsionUrge: compulsionUrge.trim(),
      actionTaken,
      avoidedSituation:
        actionTaken === 'avoided' && avoidedSituation.trim()
          ? avoidedSituation.trim()
          : undefined,
      offlinePatterns: liveOfflinePatterns,
    });
    setThoughtText('');
    setCompulsionUrge('');
    setAvoidedSituation('');
    setErrorMsg(null);
    setLatestAnalysis(null);
    const postAssessment = assessEthicalCrisisSignal({
      text: `${trimmed} ${compulsionUrge}`,
      anxietyLevel,
    });
    if (postAssessment.tier !== 'none') {
      onTriggerCrisis(
        postAssessment.bannerMessage,
        postAssessment.tier === 'self_harm',
        postAssessment.tier,
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = thoughtText.trim();
    if (trimmed.length < 3) {
      setErrorMsg('Lütfen en az 3 karakterlik bir düşünce notu yazın.');
      return;
    }
    if (instantCrisis.isSelfHarmRisk) {
      onTriggerCrisis(instantCrisis.matchedHint, true, 'self_harm');
    }
    setErrorMsg(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch(resolveApiUrl('/api/analyze'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          thoughtText: trimmed,
          anxietyBefore: anxietyLevel,
          compulsionUrge: compulsionUrge.trim(),
        }),
      });
      const data = (await res.json()) as {
        model?: string;
        latencyMs?: number;
        analysis?: AiThoughtAnalysis;
        message?: string;
      };
      if (!res.ok || !data.analysis) {
        setErrorMsg(
          data.message ||
            'Yapay zekâ servisine ulaşılamadı. Kaydınızı yerel olarak saklayabilirsiniz.',
        );
        return;
      }

      const now = Date.now();
      onSaveEntry({
        id: `ent_${now}_${Math.random().toString(36).slice(2, 6)}`,
        participantCode,
        timestamp: now,
        dateKey: toDateKey(now),
        anxietyBefore: anxietyLevel,
        thoughtText: trimmed,
        compulsionUrge: compulsionUrge.trim(),
        actionTaken,
        avoidedSituation:
          actionTaken === 'avoided' && avoidedSituation.trim()
            ? avoidedSituation.trim()
            : undefined,
        offlinePatterns: liveOfflinePatterns,
        aiAnalysis: data.analysis,
        aiLatencyMs: data.latencyMs,
        aiModel: data.model,
      });

      setThoughtText('');
      setCompulsionUrge('');
      setAvoidedSituation('');
      setLatestAnalysis({
        analysis: data.analysis,
        latencyMs: data.latencyMs,
      });

      const postAssessment = assessEthicalCrisisSignal({
        text: `${trimmed} ${compulsionUrge}`,
        anxietyLevel,
        aiRiskLevel: data.analysis.riskLevel,
      });
      if (postAssessment.tier !== 'none') {
        onTriggerCrisis(
          postAssessment.bannerMessage,
          postAssessment.tier === 'self_harm',
          postAssessment.tier,
        );
      }
    } catch {
      setErrorMsg('Sunucuya bağlanılamadı. Çevrimdışı kaydedebilirsiniz.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-4 pb-3">
      {liveAssessment.tier !== 'none' && (
        <div
          className={`rounded-2xl p-3.5 shadow-lg space-y-2 ${
            liveAssessment.tier === 'self_harm'
              ? 'bg-rose-600 text-white'
              : 'bg-amber-500 text-white'
          }`}
        >
          <p className="text-xs font-extrabold">{liveAssessment.title}</p>
          <p className="text-[11px] leading-relaxed text-white/95">
            {liveAssessment.bannerMessage}
          </p>
          <button
            type="button"
            onClick={() =>
              onTriggerCrisis(
                liveAssessment.bannerMessage,
                liveAssessment.tier === 'self_harm',
                liveAssessment.tier,
              )
            }
            className={`w-full min-h-[40px] rounded-xl bg-white font-bold text-xs ${
              liveAssessment.tier === 'self_harm'
                ? 'text-rose-700'
                : 'text-amber-900'
            }`}
          >
            Kriz ve Profesyonel Destek Ekranını Aç
          </button>
        </div>
      )}

      {softLimitReached ? (
        <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
          <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Bugün İçin Yeterli, Yarın Devam Edebilirsin
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Bugün {todayEntryCount} kayıt eklediniz. Sık kayıt tutmak veya
            yapay zekâya sürekli soru sormak zorlantılı bir kontrole dönüşebilir.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenTool('delay')}
              className="min-h-[42px] rounded-xl bg-[#4D22B3] text-white text-xs font-semibold"
            >
              Geciktirme Molası Aç
            </button>
            <button
              type="button"
              onClick={() => setBypassSoftLimit(true)}
              className="min-h-[42px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200 text-xs font-semibold"
            >
              Yine de Kaydet
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3"
        >
          <div>
            <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Tetikleyici ve Düşünce-Davranış Kaydı
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Zorlayıcı düşünceyi, kaçınma ve zihinsel ritüelleri kaydedin
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Kaygı Düzeyi</span>
              <span className="font-mono tabular-nums text-[#4D22B3] dark:text-violet-300">
                {anxietyLevel} / 10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={anxietyLevel}
              onChange={(e) => onChangeAnxiety(Number(e.target.value))}
              className="uyanik-slider w-full mt-2 bg-[#E7E1F5] dark:bg-[#3A286E]"
              aria-label="Günlük kayıt kaygı seviyesi"
            />
          </div>

          <textarea
            rows={3}
            value={thoughtText}
            onChange={(e) => setThoughtText(e.target.value)}
            placeholder="Ne tetikledi ve zihninizden hangi zorlayıcı düşünce geçti?"
            maxLength={1200}
            className="w-full rounded-2xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3.5 py-2.5 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4D22B3]/40 resize-none"
          />

          {liveOfflinePatterns.length > 0 && (
            <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#4D22B3] dark:text-violet-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Çevrimdışı İşaretleyici: {liveOfflinePatterns[0].label}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {liveOfflinePatterns[0].psychoNote}
              </p>
            </div>
          )}

          <input
            type="text"
            value={compulsionUrge}
            onChange={(e) => setCompulsionUrge(e.target.value)}
            placeholder="Hangi zorlantıyı (kontrol, yıkama, zihinden sayma vb.) yapmak istediniz?"
            maxLength={200}
            className="w-full min-h-[42px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4D22B3]/40"
          />

          <div className="grid grid-cols-2 gap-1.5">
            {ACTION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActionTaken(opt.id)}
                className={`min-h-[38px] rounded-xl px-2.5 text-[11px] font-semibold transition-colors ${
                  actionTaken === opt.id
                    ? 'bg-[#4D22B3] text-white'
                    : 'bg-[#F4F2F9] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
                } ${opt.id === 'performed' ? 'col-span-2' : ''}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {actionTaken === 'avoided' && (
            <input
              type="text"
              value={avoidedSituation}
              onChange={(e) => setAvoidedSituation(e.target.value)}
              placeholder="Hangi yer, nesne veya durumdan kaçındınız?"
              maxLength={120}
              className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
            />
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-100 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="min-h-[40px] rounded-xl bg-[#4D22B3] hover:bg-[#3F1998] disabled:opacity-60 text-white font-semibold text-xs"
                >
                  Tekrar Dene
                </button>
                <button
                  type="button"
                  onClick={saveLocalOnly}
                  className="min-h-[40px] rounded-xl bg-amber-600 text-white font-semibold text-xs"
                >
                  Yerel Kaydet
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full min-h-[46px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] disabled:opacity-60 text-white font-semibold text-xs flex items-center justify-center gap-2"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analiz Ediliyor...</span>
              </>
            ) : (
              <>
                <span>Kaydet ve Analiz Et</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {latestAnalysis && (
        <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#4D22B3] dark:text-violet-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {latestAnalysis.analysis.theme}
            </span>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {latestAnalysis.latencyMs ?? 0} ms
            </span>
          </div>
          <p className="text-xs leading-relaxed">
            {latestAnalysis.analysis.awarenessNote}
          </p>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 text-xs space-y-2">
            <p className="leading-relaxed">
              <strong>Önerilen Adım:</strong> {latestAnalysis.analysis.nextStep}
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenTool(latestAnalysis.analysis.recommendedTool)
              }
              className="w-full min-h-[40px] rounded-xl bg-[#4D22B3] text-white font-semibold text-xs"
            >
              {TOOL_LABELS[latestAnalysis.analysis.recommendedTool]} Başlat
            </button>
          </div>
          {latestAnalysis.analysis.riskLevel !== 'normal' && (
            <button
              type="button"
              onClick={() =>
                onTriggerCrisis(
                  undefined,
                  latestAnalysis.analysis.riskLevel === 'crisis',
                  latestAnalysis.analysis.riskLevel === 'crisis'
                    ? 'self_harm'
                    : 'compulsion_crisis',
                )
              }
              className="w-full min-h-[40px] rounded-xl bg-amber-100 text-amber-900 font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Kriz ve Profesyonel Destek Ekranını Aç</span>
            </button>
          )}
        </div>
      )}

      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Kayıt Geçmişi
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {sortedEntries.length} kayıt
          </span>
        </div>

        {sortedEntries.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Henüz günlük kaydı eklenmedi.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {sortedEntries.slice(0, 15).map((entry) => (
              <div key={entry.id} className="py-3 first:pt-1 last:pb-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-semibold text-[#241152] dark:text-violet-200">
                      {formatTurkishDate(entry.dateKey)} ·{' '}
                      {formatTime(entry.timestamp)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Kaygı {entry.anxietyBefore}/10
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ACTION_LABELS[entry.actionTaken]}</span>
                    {entry.aiAnalysis?.theme && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4D22B3] dark:text-violet-300 font-medium">
                          {entry.aiAnalysis.theme}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="Kaydı sil"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-xs leading-relaxed">
                  {entry.thoughtText}
                </p>
                {entry.avoidedSituation && (
                  <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                    Kaçınılan durum: {entry.avoidedSituation}
                  </p>
                )}
                {entry.offlinePatterns && entry.offlinePatterns.length > 0 && (
                  <p className="mt-1 text-[11px] text-[#4D22B3] dark:text-violet-300">
                    Kalıp: {entry.offlinePatterns.map((p) => p.label).join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

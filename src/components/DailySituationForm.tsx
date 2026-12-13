import React, {useMemo, useState} from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Heart,
  Loader2,
  ShieldAlert,
  Sparkles,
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
import {toDateKey} from '../utils/storage';
import {detectTurkishCognitivePatterns} from '../utils/turkishPatterns';

interface DailySituationFormProps {
  participantCode: string;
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

export const DailySituationForm: React.FC<DailySituationFormProps> = ({
  participantCode,
  todayEntryCount,
  softDailyLimit,
  anxietyLevel,
  onChangeAnxiety,
  onSaveEntry,
  onOpenTool,
  onOpenValues,
  onTriggerCrisis,
}) => {
  const [thoughtText, setThoughtText] = useState('');
  const [compulsionUrge, setCompulsionUrge] = useState('');
  const [avoidedSituation, setAvoidedSituation] = useState('');
  const [actionTaken, setActionTaken] = useState<ActionTaken>('observing');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bypassSoftLimit, setBypassSoftLimit] = useState(false);
  const [latestResult, setLatestResult] = useState<{
    entry: JournalEntry;
    analysis?: AiThoughtAnalysis;
    latencyMs?: number;
  } | null>(null);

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

  const saveEntryLocallyOnly = () => {
    const trimmed = thoughtText.trim();
    if (trimmed.length < 3) {
      setErrorMsg('Lütfen en az 3 karakterlik bir düşünce notu yazın.');
      return;
    }
    const now = Date.now();
    const entry: JournalEntry = {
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
    };
    onSaveEntry(entry);
    setThoughtText('');
    setCompulsionUrge('');
    setAvoidedSituation('');
    setErrorMsg(null);
    setLatestResult({entry});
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

  const handleAnalyzeAndSave = async (e: React.FormEvent) => {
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
      const response = await fetch(resolveApiUrl('/api/analyze'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          thoughtText: trimmed,
          anxietyBefore: anxietyLevel,
          compulsionUrge: compulsionUrge.trim(),
        }),
      });

      const data = (await response.json()) as {
        model?: string;
        latencyMs?: number;
        analysis?: AiThoughtAnalysis;
        message?: string;
      };

      if (!response.ok || !data.analysis) {
        setErrorMsg(
          data.message ||
            'Yapay zekâ servisine şu an ulaşılamıyor. Kaydınızı yerel olarak saklayabilirsiniz.',
        );
        setIsAnalyzing(false);
        return;
      }

      const now = Date.now();
      const entry: JournalEntry = {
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
      };

      onSaveEntry(entry);
      setThoughtText('');
      setCompulsionUrge('');
      setAvoidedSituation('');
      setLatestResult({
        entry,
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
      setErrorMsg(
        'Sunucuya bağlanılamadı. Çevrimdışı kalıp kural tabanlı analizle yerel kaydedebilirsiniz.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <>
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
            Bugün {todayEntryCount} düşünce kaydı tamamladın. OKB’de sık kayıt
            tutmak veya sürekli analiz görmek de kontrol ve güvence döngüsüne
            dönüşebilir. Şimdi hayatındaki değerlere yönelik küçük bir adım
            atabilir veya nefes egzersizi açabilirsin.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenValues}
              className="min-h-[42px] rounded-xl bg-[#4D22B3] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Değer Adımı Seç</span>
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
          onSubmit={handleAnalyzeAndSave}
          className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-[0_14px_34px_rgba(14,4,38,0.32)]"
        >
          <div className="text-center">
            <h2 className="text-base font-extrabold tracking-wide text-[#241152] dark:text-violet-200">
              GÜNLÜK DURUM
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Kaygı Seviyesi
            </p>
          </div>

          <div className="mt-2.5">
            <input
              type="range"
              min={1}
              max={10}
              value={anxietyLevel}
              onChange={(e) => onChangeAnxiety(Number(e.target.value))}
              className="uyanik-slider w-full"
              style={{
                background: `linear-gradient(to right, #4D22B3 0%, #4D22B3 ${
                  ((anxietyLevel - 1) / 9) * 100
                }%, #E7E1F5 ${((anxietyLevel - 1) / 9) * 100}%, #E7E1F5 100%)`,
              }}
              aria-label="Şu anki kaygı seviyesi 1 ile 10 arası"
            />
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-1">
              <span>1-10</span>
              <span className="font-bold text-[#4D22B3] dark:text-violet-300">
                Seçilen: {anxietyLevel}
              </span>
              <span>1-10</span>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            <textarea
              rows={3}
              value={thoughtText}
              onChange={(e) => setThoughtText(e.target.value)}
              placeholder="Zorlayıcı düşüncelerinizi kısaca not edin (ör. Ya ocağı açık bıraktıysam?)..."
              maxLength={1200}
              className="w-full rounded-2xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3.5 py-2.5 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4D22B3]/40 resize-none leading-relaxed"
            />

            {liveOfflinePatterns.length > 0 && (
              <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[#4D22B3] dark:text-violet-300">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Çevrimdışı Kalıp İşaretleyici: {liveOfflinePatterns[0].label}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {liveOfflinePatterns[0].psychoNote}
                </p>
                <p className="text-[10px] text-slate-400">
                  Yakalanan ifade: &ldquo;
                  {liveOfflinePatterns[0].matchedPhrases.join(', ')}&rdquo; ·
                  Kural tabanlı Türkçe analiz
                </p>
              </div>
            )}

            <input
              type="text"
              value={compulsionUrge}
              onChange={(e) => setCompulsionUrge(e.target.value)}
              placeholder="Eşlik eden dürtü (kontrol, yıkama, zihinden sayma vb.) — isteğe bağlı"
              maxLength={200}
              className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4D22B3]/40"
            />

            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Verdiğiniz Tepki (Kaçınma ve Zihinsel Ritüel Dâhil)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {ACTION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setActionTaken(opt.id)}
                    className={`min-h-[38px] rounded-xl px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap truncate ${
                      actionTaken === opt.id
                        ? 'bg-[#4D22B3] text-white'
                        : 'bg-[#F4F2F9] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
                    } ${opt.id === 'performed' ? 'col-span-2' : ''}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {actionTaken === 'avoided' && (
              <input
                type="text"
                value={avoidedSituation}
                onChange={(e) => setAvoidedSituation(e.target.value)}
                placeholder="Hangi yer, nesne veya durumdan kaçındınız? (ör. kapı kolu)"
                maxLength={120}
                className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
              />
            )}
          </div>

          {errorMsg && (
            <div className="mt-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-100 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-snug">{errorMsg}</p>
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
                  onClick={saveEntryLocallyOnly}
                  className="min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs"
                >
                  Yerel Kaydet
                </button>
              </div>
            </div>
          )}

          <div className="mt-3.5 grid grid-cols-1 gap-2">
            <button
              type="submit"
              disabled={isAnalyzing}
              className="w-full min-h-[46px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] disabled:opacity-60 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Farkındalık Analizi Yapılıyor...</span>
                </>
              ) : (
                <>
                  <span>Farkındalık Analizi &amp; Kaydet</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {latestResult && (
        <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
          {latestResult.analysis ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#4D22B3] dark:text-violet-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{latestResult.analysis.theme}</span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {latestResult.latencyMs ?? 0} ms
                </span>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                <span>{latestResult.analysis.cognitivePattern}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {latestResult.analysis.reassuranceAvoided
                    ? 'Güvencesiz Yönlendirme'
                    : 'Gözlem Notu'}
                </span>
              </div>

              <p className="text-xs leading-relaxed">
                {latestResult.analysis.awarenessNote}
              </p>

              <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 text-xs space-y-2">
                <p className="leading-relaxed">
                  <strong className="font-semibold">Sonraki Adım:</strong>{' '}
                  {latestResult.analysis.nextStep}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onOpenTool(latestResult.analysis!.recommendedTool)
                  }
                  className="w-full min-h-[42px] rounded-xl bg-[#4D22B3] text-white font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <span>
                    Önerilen Rutini Başlat:{' '}
                    {TOOL_LABELS[latestResult.analysis.recommendedTool]}
                  </span>
                </button>
              </div>

              {latestResult.analysis.riskLevel !== 'normal' && (
                <button
                  type="button"
                  onClick={() =>
                    onTriggerCrisis(
                      undefined,
                      latestResult.analysis?.riskLevel === 'crisis',
                      latestResult.analysis?.riskLevel === 'crisis'
                        ? 'self_harm'
                        : 'compulsion_crisis',
                    )
                  }
                  className="w-full min-h-[42px] rounded-xl bg-amber-100 text-amber-900 font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Kriz ve Profesyonel Destek Ekranını Aç</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle2 className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
              <span>
                Kayıt yerel olarak eklendi ve günlük seriniz güncellendi.
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
};

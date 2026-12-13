import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  Check,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  CopingSession,
  CopingToolId,
  CrisisTier,
  UrgeWavePoint,
} from '../types/uyanik';
import {toDateKey} from '../utils/storage';
import {
  computeProgressiveDelayRecommendation,
  MAX_DELAY_MINUTES,
} from '../utils/progressiveDelay';

interface CopingSheetProps {
  tool: CopingToolId | null;
  initialAnxiety: number;
  sessions: CopingSession[];
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: () => void;
  onClose: () => void;
  onCompleteSession: (session: CopingSession) => void;
  onTriggerCrisis?: (
    reason?: string,
    isSelfHarmUrgent?: boolean,
    tier?: CrisisTier,
  ) => void;
}

const TOOL_META: Record<
  CopingToolId,
  {title: string; subtitle: string; guidance: string}
> = {
  breathing: {
    title: 'Nefes Egzersizi (4-4-6)',
    subtitle: 'Fiziksel alarm tepkisini yavaşlatın',
    guidance:
      'Düşünceyi çözmeye veya onaylamaya çalışmadan yalnızca nefes ritmine eşlik edin.',
  },
  grounding: {
    title: 'Dikkat Kaydırma (5-4-3-2-1)',
    subtitle: 'Zihinsel döngüden şimdiki ana geçin',
    guidance:
      'Çevrenizdeki duyusal uyaranları sırayla fark edip işaretleyin.',
  },
  delay: {
    title: 'Geciktirme Adımı (Dürtü Dalgası)',
    subtitle: 'Zorlantılı davranışı erteleme pratiği',
    guidance:
      'Dürtü bir dalgadır: ritüeli yapmadan her 1 dakikada kaygı puanınızı işaretleyip eğrinin doğal inişini gözlemleyin.',
  },
};

const GROUNDING_STEPS = [
  'Etrafınızda görebildiğiniz 5 nesneyi içinizden adlandırın',
  'Dokunabildiğiniz 4 farklı yüzeyi hissedin',
  'Şu an duyabildiğiniz 3 sesi ayırt edin',
  'Algılayabildiğiniz 2 kokuyu fark edin',
  '1 derin nefes alıp odadaki hissi gözlemleyin',
];

function speakTurkish(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = 0.92;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Speech synthesis unavailable
  }
}

function stopSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export const UrgeWaveSvg: React.FC<{points: UrgeWavePoint[]}> = ({points}) => {
  if (points.length === 0) return null;
  const w = 280;
  const h = 92;
  const padX = 24;
  const padY = 12;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? w / 2
        : padX + (idx / (points.length - 1)) * usableW;
    const y = padY + ((10 - pt.anxiety) / 9) * usableH;
    return {x, y, pt};
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x},${h - padY} ` +
        coords.map((c) => `L ${c.x},${c.y}`).join(' ') +
        ` L ${coords[coords.length - 1].x},${h - padY} Z`
      : '';

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-24"
      role="img"
      aria-label="Dürtü dalgası kaygı eğrisi"
    >
      {[2, 5, 8, 10].map((tick) => {
        const ty = padY + ((10 - tick) / 9) * usableH;
        return (
          <g key={tick}>
            <line
              x1={padX}
              y1={ty}
              x2={w - padX}
              y2={ty}
              stroke="#E2D9F3"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <text
              x="4"
              y={ty + 3}
              fontSize="8"
              fill="#94A3B8"
              fontFamily="JetBrains Mono, monospace"
            >
              {tick}
            </text>
          </g>
        );
      })}
      {areaPath && (
        <path d={areaPath} fill="#4D22B3" fillOpacity="0.14" />
      )}
      {coords.length > 1 && (
        <polyline
          fill="none"
          stroke="#4D22B3"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
      )}
      {coords.map((c, idx) => (
        <g key={`${c.pt.elapsedSec}_${idx}`}>
          <circle cx={c.x} cy={c.y} r="3.5" fill="#4D22B3" />
          <text
            x={c.x}
            y={h - 2}
            textAnchor="middle"
            fontSize="8"
            fill="#94A3B8"
            fontFamily="JetBrains Mono, monospace"
          >
            {c.pt.label}
          </text>
        </g>
      ))}
    </svg>
  );
};

export const CopingSheet: React.FC<CopingSheetProps> = ({
  tool,
  initialAnxiety,
  sessions,
  voiceGuideEnabled,
  onToggleVoiceGuide,
  onClose,
  onCompleteSession,
  onTriggerCrisis,
}) => {
  const delayRec = useMemo(
    () => computeProgressiveDelayRecommendation(sessions),
    [sessions],
  );
  const [stage, setStage] = useState<'pre' | 'active' | 'post'>('pre');
  const [anxietyBefore, setAnxietyBefore] = useState(initialAnxiety);
  const [anxietyAfter, setAnxietyAfter] = useState(
    Math.max(1, initialAnxiety - 1),
  );
  const [liveWaveScore, setLiveWaveScore] = useState(initialAnxiety);
  const [wavePoints, setWavePoints] = useState<UrgeWavePoint[]>([]);
  const [wavePromptDue, setWavePromptDue] = useState(false);
  const lastPromptMinRef = useRef<number>(0);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [delayMinutes, setDelayMinutes] = useState(delayRec.recommendedMin);
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>(
    Array(GROUNDING_STEPS.length).fill(false),
  );
  const lastSpokenPhaseRef = useRef<string>('');

  useEffect(() => {
    if (!tool) {
      stopSpeech();
      return;
    }
    setStage('pre');
    setAnxietyBefore(initialAnxiety);
    setAnxietyAfter(Math.max(1, initialAnxiety - 1));
    setLiveWaveScore(initialAnxiety);
    setWavePoints([]);
    setWavePromptDue(false);
    lastPromptMinRef.current = 0;
    setElapsedSec(0);
    setRunning(false);
    setDelayMinutes(delayRec.recommendedMin);
    lastSpokenPhaseRef.current = '';
    setCheckedSteps(Array(GROUNDING_STEPS.length).fill(false));
    return () => stopSpeech();
  }, [tool, initialAnxiety, delayRec.recommendedMin]);

  useEffect(() => {
    if (stage !== 'active' || !running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, running]);

  // Prompt user every 60 seconds during active session to record Urge Wave anxiety
  useEffect(() => {
    if (stage !== 'active' || !running) return;
    const currentMin = Math.floor(elapsedSec / 60);
    if (currentMin >= 1 && currentMin > lastPromptMinRef.current) {
      lastPromptMinRef.current = currentMin;
      setWavePromptDue(true);
    }
  }, [elapsedSec, stage, running]);

  const breathPhase = useMemo(() => {
    const cycle = elapsedSec % 14;
    if (cycle < 4) {
      return {
        key: `in_${Math.floor(elapsedSec / 14)}`,
        label: 'Nefes Al',
        voiceText: 'Burundan derin nefes alın.',
        secLeft: 4 - cycle,
        scale: 'scale-110',
      };
    }
    if (cycle < 8) {
      return {
        key: `hold_${Math.floor(elapsedSec / 14)}`,
        label: 'Tut',
        voiceText: 'Nefesi tutun.',
        secLeft: 8 - cycle,
        scale: 'scale-110',
      };
    }
    return {
      key: `out_${Math.floor(elapsedSec / 14)}`,
      label: 'Yavaşça Ver',
      voiceText: 'Ağızdan yavaşça verin.',
      secLeft: 14 - cycle,
      scale: 'scale-90',
    };
  }, [elapsedSec]);

  useEffect(() => {
    if (
      stage === 'active' &&
      running &&
      voiceGuideEnabled &&
      tool === 'breathing' &&
      lastSpokenPhaseRef.current !== breathPhase.key
    ) {
      lastSpokenPhaseRef.current = breathPhase.key;
      speakTurkish(breathPhase.voiceText);
    }
  }, [stage, running, voiceGuideEnabled, tool, breathPhase]);

  if (!tool) return null;

  const meta = TOOL_META[tool];
  const targetDelaySec = delayMinutes * 60;
  const remainingDelaySec = Math.max(0, targetDelaySec - elapsedSec);

  const formatMmSs = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleStart = () => {
    setStage('active');
    setElapsedSec(0);
    setRunning(true);
    lastPromptMinRef.current = 0;
    setWavePromptDue(false);
    setLiveWaveScore(anxietyBefore);
    setWavePoints([{elapsedSec: 0, label: '0 dk', anxiety: anxietyBefore}]);
    lastSpokenPhaseRef.current = '';
    if (voiceGuideEnabled) {
      if (tool === 'grounding') {
        speakTurkish(
          'Dikkat kaydırma başlıyor. Çevrenizde görebildiğiniz beş nesneyi içinizden sayın.',
        );
      } else if (tool === 'delay') {
        speakTurkish(
          'Erteleme sayacı başladı. Düşünce bir dalgadır; ritüeli yapmadan geçmesini izleyin.',
        );
      }
    }
  };

  const handleRecordWavePoint = (score: number) => {
    const minLabel =
      elapsedSec < 60
        ? `${elapsedSec}sn`
        : `${Math.round((elapsedSec / 60) * 10) / 10}dk`;
    setWavePoints((prev) => [
      ...prev,
      {elapsedSec, label: minLabel, anxiety: score},
    ]);
    setAnxietyAfter(score);
    setWavePromptDue(false);
  };

  const handleFinishActive = () => {
    setRunning(false);
    stopSpeech();
    setStage('post');
  };

  const handleSave = () => {
    stopSpeech();
    const now = Date.now();
    const finalWaves: UrgeWavePoint[] = [
      ...wavePoints,
      {
        elapsedSec: Math.max(10, elapsedSec),
        label: 'Son',
        anxiety: anxietyAfter,
      },
    ];
    const session: CopingSession = {
      id: `ses_${now}_${Math.random().toString(36).slice(2, 6)}`,
      tool,
      timestamp: now,
      dateKey: toDateKey(now),
      durationSec: Math.max(10, elapsedSec),
      anxietyBefore,
      anxietyAfter,
      delta: anxietyBefore - anxietyAfter,
      wavePoints: finalWaves,
    };
    onCompleteSession(session);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="absolute inset-0 z-40 bg-[#140730]/75 backdrop-blur-sm flex items-end"
    >
      <div className="w-full rounded-t-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border-t border-transparent dark:border-white/10 px-5 pt-3 pb-6 shadow-2xl max-h-[90%] overflow-y-auto uyanik-scroll">
        <div className="w-10 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-3" />

        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold">{meta.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {meta.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (voiceGuideEnabled) stopSpeech();
                onToggleVoiceGuide();
              }}
              aria-label={
                voiceGuideEnabled
                  ? 'Sesli rehberi kapat'
                  : 'Sesli rehberi aç'
              }
              title={
                voiceGuideEnabled ? 'Sesli Rehber Açık' : 'Sesli Rehber Kapalı'
              }
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${
                voiceGuideEnabled
                  ? 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-300'
                  : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              {voiceGuideEnabled ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Kapat"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {stage === 'pre' && (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300 bg-[#F5F3FA] dark:bg-[#2A1B54] rounded-2xl p-3.5 leading-relaxed">
              {meta.guidance}
            </p>

            <div>
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Şu Anki Kaygı Puanı</span>
                <span className="font-mono tabular-nums text-[#4D22B3] dark:text-violet-300 text-base">
                  {anxietyBefore} / 10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={anxietyBefore}
                onChange={(e) => setAnxietyBefore(Number(e.target.value))}
                className="uyanik-slider w-full mt-2.5 bg-[#E6DDF7] dark:bg-[#3A286E]"
                aria-label="Oturum öncesi kaygı puanı"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>1 · Sakin</span>
                <span>10 · Çok Yoğun</span>
              </div>
            </div>

            {tool === 'delay' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Kademeli Erteleme Süresi
                  </p>
                  <span className="text-[10px] font-mono text-[#4D22B3] dark:text-violet-300">
                    Üst sınır: {MAX_DELAY_MINUTES} dk
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {delayRec.options.map((min) => {
                    const isRec = min === delayRec.recommendedMin;
                    return (
                      <button
                        key={min}
                        type="button"
                        onClick={() => setDelayMinutes(min)}
                        className={`min-h-[48px] rounded-xl text-xs font-semibold transition-colors flex flex-col items-center justify-center ${
                          delayMinutes === min
                            ? 'bg-[#4D22B3] text-white'
                            : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <span>{min} Dakika</span>
                        {isRec && (
                          <span
                            className={`text-[9px] font-normal ${
                              delayMinutes === min
                                ? 'text-violet-200'
                                : 'text-[#4D22B3] dark:text-violet-300'
                            }`}
                          >
                            Önerilen
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug bg-[#FAF8FE] dark:bg-[#2A1B54]/70 rounded-xl p-2.5">
                  {delayRec.rationale}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleStart}
              className="w-full min-h-[48px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Uygulamayı Başlat</span>
            </button>
          </div>
        )}

        {stage === 'active' && (
          <div className="mt-4 space-y-4">
            {tool === 'breathing' && (
              <div className="flex flex-col items-center py-2">
                <div
                  className={`w-32 h-32 rounded-full bg-gradient-to-br from-[#6233D1] to-[#3B178C] text-white flex flex-col items-center justify-center shadow-lg transition-transform duration-1000 ${breathPhase.scale}`}
                >
                  <span className="text-sm font-semibold">
                    {breathPhase.label}
                  </span>
                  <span className="text-2xl font-mono font-bold tabular-nums mt-0.5">
                    {breathPhase.secLeft}s
                  </span>
                </div>
                <p className="mt-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Geçen süre: {formatMmSs(elapsedSec)} · Döngü:{' '}
                  {Math.floor(elapsedSec / 14) + 1}
                </p>
              </div>
            )}

            {tool === 'grounding' && (
              <div className="space-y-2">
                {GROUNDING_STEPS.map((step, idx) => {
                  const done = checkedSteps[idx];
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() =>
                        setCheckedSteps((prev) =>
                          prev.map((v, i) => (i === idx ? !v : v)),
                        )
                      }
                      className={`w-full min-h-[44px] rounded-2xl p-2.5 text-left text-xs flex items-center gap-3 border transition-colors ${
                        done
                          ? 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-[#4D22B3] text-[#2B145B] dark:text-violet-100'
                          : 'bg-white dark:bg-[#1E133B] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                          done
                            ? 'bg-[#4D22B3] border-[#4D22B3] text-white'
                            : 'border-slate-300 dark:border-white/25 text-slate-400'
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5" /> : 5 - idx}
                      </span>
                      <span className="leading-snug">{step}</span>
                    </button>
                  );
                })}
                <p className="text-right text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Süre: {formatMmSs(elapsedSec)}
                </p>
              </div>
            )}

            {tool === 'delay' && (
              <div className="flex flex-col items-center py-2">
                <div className="w-36 h-36 rounded-full border-4 border-[#E6DDF7] dark:border-[#3A286E] flex flex-col items-center justify-center bg-[#FAF8FE] dark:bg-[#2A1B54]">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                    Kalan Erteleme
                  </span>
                  <span className="text-3xl font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300 mt-1">
                    {formatMmSs(remainingDelaySec)}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Hedef: {delayMinutes} dk
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-center text-slate-600 dark:text-slate-300 leading-relaxed max-w-[290px]">
                  Ritüeli gerçekleştirmeden yalnızca kaygı dalgasının iniş-çıkışını
                  izleyin.
                </p>
              </div>
            )}

            {/* Live Urge Wave Tracker (Every 1 min or manual tap) */}
            <div
              className={`rounded-2xl p-3 space-y-2 border ${
                wavePromptDue
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700'
                  : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#241152] dark:text-violet-200 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
                  {wavePromptDue
                    ? '1 Dakika Geçti · Şu An Kaygın Kaç?'
                    : 'Dürtü Dalgası Eğrisi (Canlı)'}
                </span>
                <span className="font-mono font-semibold text-[#4D22B3] dark:text-violet-300">
                  {liveWaveScore}/10
                </span>
              </div>

              <input
                type="range"
                min={1}
                max={10}
                value={liveWaveScore}
                onChange={(e) => setLiveWaveScore(Number(e.target.value))}
                className="uyanik-slider w-full bg-[#E6DDF7] dark:bg-[#3A286E]"
                aria-label="Anlık dürtü dalgası kaygı puanı"
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {wavePoints.length} nokta kaydedildi
                </span>
                <button
                  type="button"
                  onClick={() => handleRecordWavePoint(liveWaveScore)}
                  className="min-h-[36px] px-3 rounded-xl bg-[#4D22B3] text-white text-xs font-semibold"
                >
                  Dalgaya İşle ({liveWaveScore})
                </button>
              </div>

              {wavePoints.length > 0 && <UrgeWaveSvg points={wavePoints} />}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (running) stopSpeech();
                  setRunning((r) => !r);
                }}
                className="min-h-[46px] px-4 rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#431E85] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Duraklat</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Sürdür</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setElapsedSec(0)}
                aria-label="Sıfırla"
                className="min-h-[46px] min-w-[46px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-600 dark:text-slate-200 flex items-center justify-center"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleFinishActive}
                className="flex-1 min-h-[46px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] text-white font-semibold text-xs"
              >
                Tamamla ve Puanla
              </button>
            </div>
          </div>
        )}

        {stage === 'post' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed space-y-2">
              <p>
                Oturum süresi:{' '}
                <span className="font-mono font-semibold text-[#4D22B3] dark:text-violet-300">
                  {elapsedSec} sn
                </span>
                . Son kaygı seviyenizi işaretleyin; dürtü dalgası eğrinizle
                birlikte kaydedilecektir.
              </p>
              <UrgeWaveSvg
                points={[
                  ...wavePoints,
                  {
                    elapsedSec: Math.max(10, elapsedSec),
                    label: 'Son',
                    anxiety: anxietyAfter,
                  },
                ]}
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Oturum Sonrası Kaygı Puanı</span>
                <span className="font-mono tabular-nums text-[#4D22B3] dark:text-violet-300 text-base">
                  {anxietyAfter} / 10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={anxietyAfter}
                onChange={(e) => setAnxietyAfter(Number(e.target.value))}
                className="uyanik-slider w-full mt-2.5 bg-[#E6DDF7] dark:bg-[#3A286E]"
                aria-label="Oturum sonrası kaygı puanı"
              />
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                <span>Önceki: {anxietyBefore}</span>
                <span className="font-mono font-semibold text-[#4D22B3] dark:text-violet-300">
                  Değişim:{' '}
                  {anxietyBefore - anxietyAfter >= 0
                    ? `-${anxietyBefore - anxietyAfter}`
                    : `+${anxietyAfter - anxietyBefore}`}
                </span>
              </div>
            </div>

            {anxietyAfter >= 8 && onTriggerCrisis && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 space-y-2 text-xs text-amber-900 dark:text-amber-100">
                <p className="leading-snug">
                  Mola sonrasında da kaygın 8 ve üzerinde görünüyor. İstersen
                  güvenli destek metinleri ve profesyonel hatlar için Kriz ve
                  Destek Ekranını açabilirsin.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleSave();
                    onTriggerCrisis(
                      'Baş etme molası sonrasında da kaygı puanınız yüksek (8+) kaldı. Güvenli bilgilendirme ve destek kanallarını kullanabilirsiniz.',
                      false,
                      anxietyAfter >= 9 ? 'compulsion_crisis' : 'high_anxiety',
                    );
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-amber-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Kaydet ve Kriz Destek Ekranını Aç</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[48px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] text-white font-semibold text-sm"
            >
              Dürtü Dalgası ve Ölçümü Kaydet
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

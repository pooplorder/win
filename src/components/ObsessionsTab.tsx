import React, {useMemo, useState} from 'react';
import {Brain, Clock, Plus, ShieldAlert, Trash2, Zap} from 'lucide-react';
import type {
  CopingToolId,
  CrisisTier,
  ObsessionCheckLog,
  ObsessionItem,
} from '../types/uyanik';
import {assessEthicalCrisisSignal} from '../utils/crisis';
import {formatTurkishDate, toDateKey} from '../utils/storage';

interface ObsessionsTabProps {
  items: ObsessionItem[];
  logs: ObsessionCheckLog[];
  onAddItem: (item: ObsessionItem) => void;
  onDeleteItem: (id: string) => void;
  onAddLog: (log: ObsessionCheckLog) => void;
  onOpenTool: (tool: CopingToolId) => void;
  onTriggerCrisis?: (
    reason?: string,
    isSelfHarmUrgent?: boolean,
    tier?: CrisisTier,
  ) => void;
}

const CATEGORIES: ObsessionItem['category'][] = [
  'Bulaşma',
  'Kontrol',
  'Zarar / İstem Dışı',
  'Simetri / Düzen',
  'Ruminasyon',
  'Dinî ve Ahlaki',
  'Diğer',
];

export const ObsessionsTab: React.FC<ObsessionsTabProps> = ({
  items,
  logs,
  onAddItem,
  onDeleteItem,
  onAddLog,
  onOpenTool,
  onTriggerCrisis,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ObsessionItem['category']>('Kontrol');
  const [hasMentalRitual, setHasMentalRitual] = useState(false);
  const [hasAvoidance, setHasAvoidance] = useState(false);

  // Quick check-in log state
  const [selectedObsId, setSelectedObsId] = useState<string>(
    items[0]?.id || '',
  );
  const [frequencyScore, setFrequencyScore] = useState(5);
  const [distressScore, setDistressScore] = useState(5);
  const [ritualMinutes, setRitualMinutes] = useState(10);
  const [resisted, setResisted] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const summary = useMemo(() => {
    const totalMinutes = logs.reduce((acc, l) => acc + l.ritualMinutes, 0);
    const resistedCount = logs.filter((l) => l.resisted).length;
    const avgDistress =
      logs.length > 0
        ? (
            logs.reduce((acc, l) => acc + l.distressScore, 0) / logs.length
          ).toFixed(1)
        : '—';
    const avgFreq =
      logs.length > 0
        ? (
            logs.reduce((acc, l) => acc + l.frequencyScore, 0) / logs.length
          ).toFixed(1)
        : '—';
    return {totalMinutes, resistedCount, avgDistress, avgFreq};
  }, [logs]);

  const handleCreateObsession = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 3) return;
    const item: ObsessionItem = {
      id: `obs_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: trimmed,
      category,
      hasMentalRitual,
      hasAvoidance,
      createdAt: Date.now(),
    };
    onAddItem(item);
    setSelectedObsId(item.id);
    setTitle('');
    setHasMentalRitual(false);
    setHasAvoidance(false);
  };

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    const obsId = selectedObsId || items[0]?.id;
    if (!obsId) return;
    const now = Date.now();
    onAddLog({
      id: `olog_${now}`,
      obsessionId: obsId,
      timestamp: now,
      dateKey: toDateKey(now),
      frequencyScore,
      distressScore,
      ritualMinutes: Math.max(0, ritualMinutes),
      resisted,
    });
    setSavedNotice('Günlük obsesyon ve süre değerlendirmesi kaydedildi.');
    const assessment = assessEthicalCrisisSignal({
      anxietyLevel: distressScore,
      ritualMinutes: Math.max(0, ritualMinutes),
    });
    if (assessment.tier !== 'none' && onTriggerCrisis) {
      onTriggerCrisis(assessment.bannerMessage, false, assessment.tier);
    }
  };

  const recentLogs = useMemo(
    () => [...logs].sort((a, b) => b.timestamp - a.timestamp).slice(0, 12),
    [logs],
  );

  return (
    <div className="space-y-4 pb-3">
      {/* Header Summary + Instant Urge Delay */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Obsesyon Takibi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sıklık, rahatsızlık, kaçınma ve zihinsel ritüel süresi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTool('delay')}
            className="min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1 shrink-0"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Ertele</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Ort. Şiddet
            </p>
            <p className="mt-1 text-lg font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300">
              {summary.avgDistress}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Erteleme Başarısı
            </p>
            <p className="mt-1 text-lg font-mono font-bold tabular-nums">
              {summary.resistedCount}/{logs.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Ritüel Süresi
            </p>
            <p className="mt-1 text-lg font-mono font-bold tabular-nums">
              {summary.totalMinutes} dk
            </p>
          </div>
        </div>
      </div>

      {/* Daily Check-In Form for Tracked Obsessions */}
      <form
        onSubmit={handleSaveLog}
        className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3"
      >
        <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          Günlük Obsesyon Şiddeti &amp; Süre Kaydı
        </h3>

        {items.length === 0 ? (
          <p className="text-xs text-slate-500">
            Aşağıdan takip etmek istediğiniz bir obsesyon başlığı ekleyin.
          </p>
        ) : (
          <>
            <select
              value={selectedObsId || items[0]?.id}
              onChange={(e) => setSelectedObsId(e.target.value)}
              aria-label="Takip edilen obsesyon"
              className="w-full min-h-[42px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs font-medium"
            >
              {items.map((obs) => (
                <option key={obs.id} value={obs.id}>
                  {obs.category} · {obs.title}
                </option>
              ))}
            </select>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Günlük Tekrar Sıklığı</span>
                <span className="font-mono font-bold text-[#4D22B3] dark:text-violet-300">
                  {frequencyScore}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={frequencyScore}
                onChange={(e) => setFrequencyScore(Number(e.target.value))}
                className="uyanik-slider w-full mt-1.5 bg-[#E7E1F5] dark:bg-[#3A286E]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Rahatsızlık / Kaygı Düzeyi</span>
                <span className="font-mono font-bold text-[#4D22B3] dark:text-violet-300">
                  {distressScore}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={distressScore}
                onChange={(e) => setDistressScore(Number(e.target.value))}
                className="uyanik-slider w-full mt-1.5 bg-[#E7E1F5] dark:bg-[#3A286E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Harcanan Süre (dk)
                </span>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={ritualMinutes}
                  onChange={(e) => setRitualMinutes(Number(e.target.value))}
                  className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 font-mono"
                />
              </label>

              <div className="space-y-1 text-xs">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Bugünkü Tutum
                </span>
                <button
                  type="button"
                  onClick={() => setResisted((r) => !r)}
                  className={`w-full min-h-[40px] rounded-xl text-xs font-semibold ${
                    resisted
                      ? 'bg-[#4D22B3] text-white'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {resisted ? 'Erteledim / Direndim' : 'Ritüeli Yaptım'}
                </button>
              </div>
            </div>

            {(distressScore >= 8 || ritualMinutes >= 45) && onTriggerCrisis && (
              <button
                type="button"
                onClick={() => {
                  const assessment = assessEthicalCrisisSignal({
                    anxietyLevel: distressScore,
                    ritualMinutes,
                  });
                  onTriggerCrisis(assessment.bannerMessage, false, assessment.tier);
                }}
                className="w-full min-h-[40px] rounded-xl bg-amber-100 text-amber-900 font-semibold text-xs flex items-center justify-center gap-1.5 px-3"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Yoğun Sıkıntı / Uzun Ritüel — Güvenli Destek Ekranını Aç
                </span>
              </button>
            )}

            {savedNotice && (
              <p className="text-xs text-[#4D22B3] dark:text-violet-300 font-semibold">
                {savedNotice}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] text-white font-semibold text-xs"
            >
              Obsesyon Ölçümünü Kaydet
            </button>
          </>
        )}
      </form>

      {/* Obsession Inventory Builder */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          Takip Edilen Obsesyon Listesi
        </h3>

        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold truncate">{item.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {item.category}
                  {item.hasMentalRitual ? ' · Zihinsel ritüel' : ''}
                  {item.hasAvoidance ? ' · Kaçınma' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                aria-label="Obsesyon başlığını sil"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateObsession} className="space-y-2 pt-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Yeni obsesyon teması (ör. Evde priz kontrolü)"
            maxLength={120}
            className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ObsessionItem['category'])
              }
              aria-label="Obsesyon kategorisi"
              className="min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-2.5 text-xs"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-[#4D22B3] text-white text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Listeye Ekle</span>
            </button>
          </div>
          {category === 'Dinî ve Ahlaki' && (
            <p className="text-[11px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5 text-slate-600 dark:text-slate-300 leading-snug">
              <strong>Hassas Alan Notu:</strong> Dinî ve ahlaki içerikli
              düşünceler (abdest, günah, &ldquo;vesvese&rdquo; dili) burada
              yalnızca psikolojik öz-farkındalık amacıyla takip edilir. Uygulama
              hiçbir dinî hüküm veya yorum vermez; metinlerin bir klinik
              psikolog veya psikiyatrist tarafından gözden geçirilmesi önerilir.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setHasMentalRitual((v) => !v)}
              className={`min-h-[36px] rounded-xl px-2 font-medium border ${
                hasMentalRitual
                  ? 'bg-[#4D22B3] text-white border-[#4D22B3]'
                  : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent'
              }`}
            >
              Zihinsel Ritüel İçerir
            </button>
            <button
              type="button"
              onClick={() => setHasAvoidance((v) => !v)}
              className={`min-h-[36px] rounded-xl px-2 font-medium border ${
                hasAvoidance
                  ? 'bg-[#4D22B3] text-white border-[#4D22B3]'
                  : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent'
              }`}
            >
              Kaçınma Davranışı Var
            </button>
          </div>
        </form>
      </div>

      {/* Recent Obsession Logs */}
      {recentLogs.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2">
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Son Obsesyon Takip Kayıtları
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {recentLogs.map((l) => {
              const obs = items.find((o) => o.id === l.obsessionId);
              return (
                <div
                  key={l.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">
                      {obs?.title || 'Obsesyon Kaydı'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatTurkishDate(l.dateKey)} · Sıklık {l.frequencyScore}
                      /10 · Şiddet {l.distressScore}/10
                    </p>
                  </div>
                  <div className="text-right font-mono text-[11px] shrink-0">
                    <p className="font-bold text-[#4D22B3] dark:text-violet-300 flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" />
                      {l.ritualMinutes} dk
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {l.resisted ? 'Erteledi' : 'Yaptı'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

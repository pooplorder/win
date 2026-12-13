import React, {useMemo, useState} from 'react';
import {Check, Compass, Flame, Plus, ShieldCheck, Timer} from 'lucide-react';
import type {
  CopingSession,
  JournalEntry,
  ValueCategory,
  ValueStepLog,
} from '../types/uyanik';
import {
  formatTurkishDate,
  toDateKey,
  VALUE_META,
} from '../utils/storage';

interface ProgressTabProps {
  entries: JournalEntry[];
  sessions: CopingSession[];
  currentStreak: number;
  longestStreak: number;
  activeDateKeys: Set<string>;
  selectedValues: ValueCategory[];
  valueSteps: ValueStepLog[];
  onToggleValue: (cat: ValueCategory) => void;
  onAddValueStep: (log: ValueStepLog) => void;
}

const WEEKDAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const VALUE_KEYS: ValueCategory[] = [
  'aile',
  'okul_is',
  'arkadas',
  'hobi',
  'saglik',
];

export const ProgressTab: React.FC<ProgressTabProps> = ({
  entries,
  sessions,
  currentStreak,
  longestStreak,
  activeDateKeys,
  selectedValues,
  valueSteps,
  onToggleValue,
  onAddValueStep,
}) => {
  const [stepCategory, setStepCategory] = useState<ValueCategory>(
    selectedValues[0] || 'aile',
  );
  const [stepText, setStepText] = useState('');
  const [replacedCompulsion, setReplacedCompulsion] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const last7Days = useMemo(() => {
    const list: {dateKey: string; label: string; active: boolean}[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const dk = toDateKey(d);
      list.push({
        dateKey: dk,
        label: WEEKDAY_SHORT[d.getDay()],
        active: activeDateKeys.has(dk),
      });
    }
    return list;
  }, [activeDateKeys]);

  const totalDelaySec = useMemo(
    () =>
      sessions
        .filter((s) => s.tool === 'delay')
        .reduce((acc, s) => acc + s.durationSec, 0),
    [sessions],
  );

  const positiveReductionCount = useMemo(
    () => sessions.filter((s) => s.delta > 0).length,
    [sessions],
  );

  const handleLogValueStep = (textToSave: string, cat = stepCategory) => {
    const trimmed = textToSave.trim();
    if (trimmed.length < 3) return;
    const now = Date.now();
    onAddValueStep({
      id: `val_${now}`,
      category: cat,
      stepText: trimmed,
      timestamp: now,
      dateKey: toDateKey(now),
      replacedCompulsion,
    });
    setStepText('');
    setSavedNotice('Değer odaklı küçük adım kaydedildi.');
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const recentSteps = useMemo(
    () => [...valueSteps].sort((a, b) => b.timestamp - a.timestamp).slice(0, 6),
    [valueSteps],
  );

  const milestones = [
    {
      title: 'İlk Farkındalık Kaydı',
      desc: 'Zorlayıcı bir düşünceyi yargılamadan adlandırdınız.',
      done: entries.length >= 1,
    },
    {
      title: 'İlk Erteleme veya Direnç Adımı',
      desc: 'Zorlantıyı gerçekleştirmek yerine ertelediniz veya gözlemlediniz.',
      done: entries.some(
        (e) => e.actionTaken === 'delayed' || e.actionTaken === 'resisted',
      ),
    },
    {
      title: 'Değer Odaklı İlk Küçük Adım',
      desc: 'Ritüel yerine yaşamınızda değer verdiğiniz bir alana yöneldiniz.',
      done: valueSteps.length >= 1,
    },
    {
      title: '3 Günlük Öz-Takip Serisi',
      desc: 'Art arda 3 gün kayıt veya baş etme pratiği yaptınız.',
      done: longestStreak >= 3,
    },
    {
      title: '5 Ölçümlü Baş Etme Oturumu',
      desc: 'Ön-son kaygı farkını 5 kez bilimsel olarak kaydettiniz.',
      done: sessions.length >= 5,
    },
  ];

  const activeCategory = selectedValues.includes(stepCategory)
    ? stepCategory
    : selectedValues[0] || 'aile';

  return (
    <div className="space-y-4 pb-3">
      {/* Daily Streak */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              Günlük Seri ve İlerleme
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Düzenli öz-gözlem ve erteleme pratiği
            </p>
          </div>
          <Flame className="w-5 h-5 text-[#4D22B3] dark:text-violet-300" />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Aktif Seri
            </p>
            <p className="mt-1 text-2xl font-mono font-bold tabular-nums text-[#4D22B3] dark:text-violet-300">
              {currentStreak}{' '}
              <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                gün
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Rekor Seri
            </p>
            <p className="mt-1 text-2xl font-mono font-bold tabular-nums">
              {longestStreak}{' '}
              <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                gün
              </span>
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
            Son 7 Gün Devamlılığı
          </p>
          <div className="grid grid-cols-7 gap-1.5">
            {last7Days.map((day) => (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    day.active
                      ? 'bg-[#4D22B3] text-white'
                      : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-400'
                  }`}
                >
                  {day.active ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-white/20" />
                  )}
                </div>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="rounded-2xl border border-slate-100 dark:border-white/10 p-3 flex items-center gap-2.5">
            <Timer className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Toplam Erteleme
              </p>
              <p className="font-mono font-bold text-xs tabular-nums">
                {Math.round(totalDelaySec / 60)} dk ({totalDelaySec} sn)
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/10 p-3 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kaygı Düşüşü
              </p>
              <p className="font-mono font-bold text-xs tabular-nums">
                {positiveReductionCount} / {sessions.length} oturum
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Değerler ve Küçük Adımlar (ACT / Değer Odaklı Eylem) */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
              <span>Değerler ve Küçük Adımlar</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Zorlantıyı beslemek yerine değer verdiğiniz alanlarda attığınız
              küçük adımlar
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-[#4D22B3] dark:text-violet-300 shrink-0 tabular-nums">
            {valueSteps.length} adım
          </span>
        </div>

        <div>
          <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Öncelikli Yaşam Değerleriniz (Seçin / Odaklanın)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {VALUE_KEYS.map((key) => {
              const selected = selectedValues.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onToggleValue(key);
                    setStepCategory(key);
                  }}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[#4D22B3] text-white'
                      : 'bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {VALUE_META[key].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#FAF8FE] dark:bg-[#2A1B54] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#4D22B3] dark:text-violet-300">
              {VALUE_META[activeCategory].label} İçin Küçük Adım Önerileri
            </span>
          </div>
          <div className="space-y-1.5">
            {VALUE_META[activeCategory].suggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => handleLogValueStep(sug, activeCategory)}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#1E133B] border border-[#E6E0F4] dark:border-white/10 px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:border-[#4D22B3]"
              >
                <span className="leading-snug">{sug}</span>
                <span className="text-[11px] font-semibold text-[#4D22B3] dark:text-violet-300 shrink-0">
                  + İşle
                </span>
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogValueStep(stepText, activeCategory);
            }}
            className="space-y-2 pt-1"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={stepText}
                onChange={(e) => setStepText(e.target.value)}
                placeholder="Bugün ritüel yerine ne yaptınız?"
                className="flex-1 min-h-[40px] rounded-xl bg-white dark:bg-[#1E133B] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
              />
              <button
                type="submit"
                disabled={stepText.trim().length < 3}
                className="min-h-[40px] px-3 rounded-xl bg-[#4D22B3] disabled:opacity-45 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ekle</span>
              </button>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={replacedCompulsion}
                onChange={(e) => setReplacedCompulsion(e.target.checked)}
                className="w-4 h-4 accent-[#4D22B3]"
              />
              <span>Bu adımı bir zorlantı/ritüel dürtüsü yerine seçtim</span>
            </label>
          </form>

          {savedNotice && (
            <p className="text-[11px] font-semibold text-[#4D22B3] dark:text-violet-300">
              {savedNotice}
            </p>
          )}
        </div>

        {recentSteps.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {recentSteps.map((step) => (
              <div
                key={step.id}
                className="py-2 flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-medium leading-snug">{step.stepText}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {VALUE_META[step.category].label} ·{' '}
                    {formatTurkishDate(step.dateKey)}
                    {step.replacedCompulsion ? ' · Zorlantı yerine' : ''}
                  </p>
                </div>
                <Check className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0 mt-0.5" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Milestones */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          Öz-Farkındalık Basamakları
        </h3>
        <div className="space-y-2">
          {milestones.map((m) => (
            <div
              key={m.title}
              className={`rounded-2xl p-3 border flex items-start gap-3 ${
                m.done
                  ? 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-[#D9CEF5] dark:border-white/15'
                  : 'bg-white dark:bg-[#1E133B] border-slate-100 dark:border-white/10'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  m.done
                    ? 'bg-[#4D22B3] text-white'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-400'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
              </span>
              <div>
                <p className="text-xs font-bold">{m.title}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                  {m.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

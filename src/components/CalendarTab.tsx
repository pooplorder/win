import React, {useMemo, useState} from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trash2,
} from 'lucide-react';
import type {CopingSession, JournalEntry} from '../types/uyanik';
import {
  ACTION_LABELS,
  formatTime,
  formatTurkishDate,
  toDateKey,
} from '../utils/storage';

interface CalendarTabProps {
  entries: JournalEntry[];
  sessions: CopingSession[];
  currentStreak: number;
  longestStreak: number;
  onDeleteEntry: (id: string) => void;
}

const WEEKDAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const TOOL_NAMES: Record<CopingSession['tool'], string> = {
  breathing: 'Nefes Egzersizi',
  grounding: 'Dikkat Kaydırma',
  delay: 'Geciktirme Adımı',
};

export const CalendarTab: React.FC<CalendarTabProps> = ({
  entries,
  sessions,
  currentStreak,
  longestStreak,
  onDeleteEntry,
}) => {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(
    toDateKey(today),
  );

  const dayStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {entryCount: number; sessionCount: number; maxAnxiety: number}
    >();
    for (const e of entries) {
      const cur = map.get(e.dateKey) || {
        entryCount: 0,
        sessionCount: 0,
        maxAnxiety: 0,
      };
      cur.entryCount += 1;
      cur.maxAnxiety = Math.max(cur.maxAnxiety, e.anxietyBefore);
      map.set(e.dateKey, cur);
    }
    for (const s of sessions) {
      const cur = map.get(s.dateKey) || {
        entryCount: 0,
        sessionCount: 0,
        maxAnxiety: 0,
      };
      cur.sessionCount += 1;
      cur.maxAnxiety = Math.max(cur.maxAnxiety, s.anxietyBefore);
      map.set(s.dateKey, cur);
    }
    return map;
  }, [entries, sessions]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: Array<{day: number; dateKey: string} | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(
        2,
        '0',
      )}-${String(d).padStart(2, '0')}`;
      cells.push({day: d, dateKey});
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    'tr-TR',
    {month: 'long', year: 'numeric'},
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const filteredEntries = useMemo(() => {
    const sorted = [...entries].sort((a, b) => b.timestamp - a.timestamp);
    if (!selectedDateKey) return sorted;
    return sorted.filter((e) => e.dateKey === selectedDateKey);
  }, [entries, selectedDateKey]);

  const filteredSessions = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => b.timestamp - a.timestamp);
    if (!selectedDateKey) return sorted;
    return sorted.filter((s) => s.dateKey === selectedDateKey);
  }, [sessions, selectedDateKey]);

  const todayKey = toDateKey(today);

  return (
    <div className="space-y-4 pb-3">
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Flame className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
              <span>Güncel Seri</span>
            </div>
            <p className="mt-1 text-2xl font-mono font-bold tabular-nums text-[#241152] dark:text-violet-200">
              {currentStreak}{' '}
              <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                gün
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <CalendarIcon className="w-4 h-4 text-[#4D22B3] dark:text-violet-300" />
              <span>En Uzun Seri</span>
            </div>
            <p className="mt-1 text-2xl font-mono font-bold tabular-nums text-[#241152] dark:text-violet-200">
              {longestStreak}{' '}
              <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                gün
              </span>
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Önceki ay"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F5F3FA] dark:hover:bg-white/10"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-bold capitalize">{monthTitle}</h2>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Sonraki ay"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F5F3FA] dark:hover:bg-white/10"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 mb-1">
            {WEEKDAYS_TR.map((wd) => (
              <span key={wd}>{wd}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty_${idx}`} className="h-10" />;
              }
              const stats = dayStatsMap.get(cell.dateKey);
              const isSelected = selectedDateKey === cell.dateKey;
              const isToday = cell.dateKey === todayKey;
              const hasActivity = Boolean(stats);

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() =>
                    setSelectedDateKey(isSelected ? null : cell.dateKey)
                  }
                  className={`h-10 rounded-xl flex flex-col items-center justify-center text-xs font-mono tabular-nums transition-colors relative ${
                    isSelected
                      ? 'bg-[#4D22B3] text-white font-bold'
                      : hasActivity
                        ? 'bg-[#EFEAF9] dark:bg-[#2A1B54] font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10'
                  } ${isToday && !isSelected ? 'ring-1 ring-[#4D22B3]' : ''}`}
                >
                  <span>{cell.day}</span>
                  {hasActivity && (
                    <span
                      className={`mt-0.5 h-1 w-3 rounded-full ${
                        isSelected
                          ? 'bg-white'
                          : stats!.maxAnxiety >= 8
                            ? 'bg-amber-600'
                            : 'bg-[#4D22B3]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            {selectedDateKey
              ? formatTurkishDate(selectedDateKey)
              : 'Tüm Günlük ve Oturumlar'}
          </h3>
          {selectedDateKey && (
            <button
              type="button"
              onClick={() => setSelectedDateKey(null)}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#4D22B3] dark:text-violet-300 hover:bg-[#F5F3FA] dark:hover:bg-white/10"
            >
              Tümünü Göster
            </button>
          )}
        </div>

        {filteredEntries.length === 0 && filteredSessions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            {selectedDateKey
              ? 'Bu güne ait kayıt veya oturum bulunmuyor.'
              : 'Henüz kayıt eklenmedi.'}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredEntries.length > 0 && (
              <div className="divide-y divide-slate-100 dark:divide-white/10">
                {filteredEntries.map((entry) => (
                  <div key={entry.id} className="py-2.5 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono tabular-nums font-semibold text-[#241152] dark:text-violet-200">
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
                  </div>
                ))}
              </div>
            )}

            {filteredSessions.length > 0 && (
              <div className="border-t border-slate-100 dark:border-white/10 pt-2.5 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Baş Etme Oturumları
                </p>
                {filteredSessions.map((ses) => (
                  <div
                    key={ses.id}
                    className="rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium">
                      {TOOL_NAMES[ses.tool]} · {formatTime(ses.timestamp)}
                    </span>
                    <span className="font-mono tabular-nums text-[#4D22B3] dark:text-violet-300 font-semibold">
                      {ses.anxietyBefore} → {ses.anxietyAfter}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

import type {JournalEntry} from '../types/uyanik';

export const DAY_LABELS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const HOUR_BUCKETS = [
  {id: 0, label: '00–03', min: 0, max: 3},
  {id: 1, label: '04–07', min: 4, max: 7},
  {id: 2, label: '08–11', min: 8, max: 11},
  {id: 3, label: '12–15', min: 12, max: 15},
  {id: 4, label: '16–19', min: 16, max: 19},
  {id: 5, label: '20–23', min: 20, max: 23},
];

export interface HeatmapCell {
  dayIdx: number; // 0 = Mon .. 6 = Sun
  bucketIdx: number; // 0..5
  count: number;
  avgAnxiety: number;
  maxAnxiety: number;
  riskProb: number; // 0..1 from on-device Naive Bayes
}

export interface RiskPredictionResult {
  modelType: 'Naive Bayes (Cihaz İçi)';
  sampleCount: number;
  positiveCount: number;
  sufficientData: boolean;
  accuracy: number | null; // 0..100
  auc: number | null; // 0..1
  topWindows: Array<{
    dayIdx: number;
    dayLabel: string;
    bucketIdx: number;
    bucketLabel: string;
    probability: number; // 0..100
    historicalCount: number;
  }>;
  heatmap: HeatmapCell[][];
}

function getMondayDayIndex(date: Date): number {
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7;
}

function getHourBucketIndex(hour: number): number {
  return Math.min(5, Math.max(0, Math.floor(hour / 4)));
}

function isRiskMoment(entry: JournalEntry): number {
  if (entry.anxietyBefore >= 7) return 1;
  if (
    entry.actionTaken === 'performed' ||
    entry.actionTaken === 'reassurance_sought' ||
    entry.actionTaken === 'avoided' ||
    entry.actionTaken === 'mental_ritual'
  ) {
    return 1;
  }
  return 0;
}

interface NbCounts {
  total: number;
  pos: number;
  dayPos: number[];
  dayNeg: number[];
  bucketPos: number[];
  bucketNeg: number[];
}

function fitNaiveBayes(
  samples: Array<{day: number; bucket: number; label: number}>,
): NbCounts {
  const dayPos = Array(7).fill(0);
  const dayNeg = Array(7).fill(0);
  const bucketPos = Array(6).fill(0);
  const bucketNeg = Array(6).fill(0);
  let pos = 0;

  for (const s of samples) {
    if (s.label === 1) {
      pos++;
      dayPos[s.day]++;
      bucketPos[s.bucket]++;
    } else {
      dayNeg[s.day]++;
      bucketNeg[s.bucket]++;
    }
  }
  return {total: samples.length, pos, dayPos, dayNeg, bucketPos, bucketNeg};
}

function predictNbProba(model: NbCounts, day: number, bucket: number): number {
  const neg = model.total - model.pos;
  // Laplace smoothing (alpha = 1)
  const pPos = (model.pos + 1) / (model.total + 2);
  const pNeg = (neg + 1) / (model.total + 2);

  const lPos =
    Math.log(pPos) +
    Math.log((model.dayPos[day] + 1) / (model.pos + 7)) +
    Math.log((model.bucketPos[bucket] + 1) / (model.pos + 6));
  const lNeg =
    Math.log(pNeg) +
    Math.log((model.dayNeg[day] + 1) / (neg + 7)) +
    Math.log((model.bucketNeg[bucket] + 1) / (neg + 6));

  const maxLog = Math.max(lPos, lNeg);
  const ePos = Math.exp(lPos - maxLog);
  const eNeg = Math.exp(lNeg - maxLog);
  return ePos / (ePos + eNeg);
}

function computeRocAuc(
  scores: Array<{prob: number; label: number}>,
): number | null {
  const positives = scores.filter((s) => s.label === 1);
  const negatives = scores.filter((s) => s.label === 0);
  if (positives.length === 0 || negatives.length === 0) return null;

  let wins = 0;
  for (const p of positives) {
    for (const n of negatives) {
      if (p.prob > n.prob) wins += 1;
      else if (p.prob === n.prob) wins += 0.5;
    }
  }
  return Math.round((wins / (positives.length * negatives.length)) * 100) / 100;
}

export function trainAndEvaluateRiskModel(
  entries: JournalEntry[],
): RiskPredictionResult {
  const samples = entries.map((e) => {
    const dt = new Date(e.timestamp);
    return {
      day: getMondayDayIndex(dt),
      bucket: getHourBucketIndex(dt.getHours()),
      anxiety: e.anxietyBefore,
      label: isRiskMoment(e),
    };
  });

  const fullModel = fitNaiveBayes(samples);
  const positiveCount = fullModel.pos;
  const sufficientData = samples.length >= 6;

  // Leave-One-Out Cross-Validation for honest local metrics
  let accuracy: number | null = null;
  let auc: number | null = null;
  if (sufficientData) {
    let correct = 0;
    const looScores: Array<{prob: number; label: number}> = [];
    for (let i = 0; i < samples.length; i++) {
      const train = samples.filter((_, idx) => idx !== i);
      const test = samples[i];
      const foldModel = fitNaiveBayes(train);
      const prob = predictNbProba(foldModel, test.day, test.bucket);
      const pred = prob >= 0.5 ? 1 : 0;
      if (pred === test.label) correct++;
      looScores.push({prob, label: test.label});
    }
    accuracy = Math.round((correct / samples.length) * 1000) / 10;
    auc = computeRocAuc(looScores);
  }

  // Build 7 x 6 heatmap matrix
  const heatmap: HeatmapCell[][] = Array.from({length: 7}, (_, dayIdx) =>
    Array.from({length: 6}, (_, bucketIdx) => {
      const cellSamples = samples.filter(
        (s) => s.day === dayIdx && s.bucket === bucketIdx,
      );
      const count = cellSamples.length;
      const avgAnxiety =
        count > 0
          ? Math.round(
              (cellSamples.reduce((acc, s) => acc + s.anxiety, 0) / count) * 10,
            ) / 10
          : 0;
      const maxAnxiety =
        count > 0 ? Math.max(...cellSamples.map((s) => s.anxiety)) : 0;
      const riskProb =
        samples.length > 0 ? predictNbProba(fullModel, dayIdx, bucketIdx) : 0;

      return {
        dayIdx,
        bucketIdx,
        count,
        avgAnxiety,
        maxAnxiety,
        riskProb,
      };
    }),
  );

  // Rank top 3 windows with highest predicted risk (preferring windows with observed records)
  const flat = heatmap.flat();
  const ranked = [...flat]
    .sort((a, b) => {
      const scoreA = a.riskProb + (a.count > 0 ? 0.08 : 0);
      const scoreB = b.riskProb + (b.count > 0 ? 0.08 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 3)
    .map((cell) => ({
      dayIdx: cell.dayIdx,
      dayLabel: DAY_LABELS_TR[cell.dayIdx],
      bucketIdx: cell.bucketIdx,
      bucketLabel: HOUR_BUCKETS[cell.bucketIdx].label,
      probability: Math.round(cell.riskProb * 100),
      historicalCount: cell.count,
    }));

  return {
    modelType: 'Naive Bayes (Cihaz İçi)',
    sampleCount: samples.length,
    positiveCount,
    sufficientData,
    accuracy,
    auc,
    topWindows: sufficientData ? ranked : [],
    heatmap,
  };
}

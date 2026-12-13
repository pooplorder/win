import type {OfflinePatternMatch} from '../types/uyanik';

interface PatternRule {
  patternId: string;
  label: string;
  regexes: RegExp[];
  psychoNote: string;
}

const TURKISH_PATTERN_RULES: PatternRule[] = [
  {
    patternId: 'intolerance_of_uncertainty',
    label: 'Belirsizliğe Tahammülsüzlük',
    regexes: [
      /\bya\s+[\p{L}\s]{2,40}?\bolursa\b/iu,
      /\bya\s+[\p{L}\s]{2,40}?\bolduysa\b/iu,
      /\bemin\s+olmalıyım\b/iu,
      /\bemin\s+olamıyorum\b/iu,
      /\bacaba\b/iu,
      /\bbelli\s+olmaz\b/iu,
      /\bşüphe/iu,
      /\bkontrol\s+etmezsem\b/iu,
    ],
    psychoNote:
      'Bu kayıtta belirsizliği tamamen sıfırlama isteği ("ya ... olursa / emin olamama") görünüyor. Düşünceyi kesinleştirmek yerine belirsizlikle 3 dakika kalmayı deneyebilirsiniz.',
  },
  {
    patternId: 'perfectionism_certainty',
    label: 'Kesinlik ve Ya-Hep-Ya-Hiç Arayışı',
    regexes: [
      /\bkesin\b/iu,
      /\bkesinlikle\b/iu,
      /\bmutlaka\b/iu,
      /\byüzde\s*yüz\b/iu,
      /%100/,
      /\btamamen\b/iu,
      /\bkusursuz\b/iu,
      /\basla\b/iu,
    ],
    psychoNote:
      'Metinde %100 kesinlik veya mutlak kural arayışı ("kesin / mutlaka / tamamen") saptandı. OKB %100 garanti ister; küçük bir belirsizliğe izin vermek döngüyü zayıflatır.',
  },
  {
    patternId: 'inflated_responsibility',
    label: 'Abartılmış Sorumluluk / Felaketleştirme',
    regexes: [
      /\bbenim\s+yüzümden\b/iu,
      /\bsorumlusu\s+ben\b/iu,
      /\bsuçlu\b/iu,
      /\bfelaket\b/iu,
      /\bmahvol/iu,
      /\bzarar\s+verir/iu,
      /\bkötü\s+biri/iu,
    ],
    psychoNote:
      'Olumsuz olasılıklardan aşırı kişisel sorumluluk alma ("benim yüzümden / felaket") kalıbı işaretlendi. Bir düşüncenin akla gelmesi, o olaydan sorumlu olduğunuz anlamına gelmez.',
  },
  {
    patternId: 'thought_action_fusion',
    label: 'Düşünce-Eylem Kaynaşması',
    regexes: [
      /\bdüşündüysem\b/iu,
      /\baklımdan\s+geç/iu,
      /\bistiyor\s+muyum\b/iu,
      /\byapacak\s+mıyım\b/iu,
      /\bneden\s+bunu\s+düşün/iu,
    ],
    psychoNote:
      'Zihinden geçen istem dışı bir düşünceyi eylem veya niyetle eşleştirme eğilimi görüldü. İstem dışı düşünceler değerlerinizi değil, zihnin alarm sistemini yansıtır.',
  },
  {
    patternId: 'mental_neutralizing',
    label: 'Zihinsel Nötralizasyon / Sayma Dürtüsü',
    regexes: [
      /\bsaymam\b/iu,
      /\btekrar\s+et/iu,
      /\biyi\s+düşünce/iu,
      /\bsilmem\s+gerek/iu,
      /\b(üç|beş|yedi)\s+kez\b/iu,
      /\biçimden\s+tekrar\b/iu,
    ],
    psychoNote:
      'Kayıtta rahatsız edici düşünceyi zihinsel tekrar veya sayma ile dengeleme ("nötralizasyon") dürtüsü fark edildi. Zihinsel ritüeli başlatmadan düşüncenin geçmesini izleyebilirsiniz.',
  },
  {
    patternId: 'religious_moral_scrupulosity',
    label: 'Dinî / Ahlaki Hassasiyet (Vesvese Dili)',
    regexes: [
      /\bvesvese/iu,
      /\babdest/iu,
      /\bgünah/iu,
      /\bşirk\b/iu,
      /\bküfür\b/iu,
      /\btövbe\b/iu,
      /\bnamaz/iu,
      /\bdinden\s+çık/iu,
      /\bharam\b/iu,
      /\bkabul\s+oldu\s+mu\b/iu,
      /\btemiz\s+olmadı\s+mı\b/iu,
    ],
    psychoNote:
      'Bu kayıtta Türkiye bağlamında sık görülen dinî/ahlaki içerikli obsesif şüphe ("vesvese") dili algılandı. Uygulama hiçbir dinî hüküm veya yorum vermez; bu metinler uzman incelemesine tabidir. İsterseniz düşünceyi tartışmadan sadece erteleme molasını deneyebilirsiniz.',
  },
];

export function detectTurkishCognitivePatterns(
  text: string,
): OfflinePatternMatch[] {
  const normalized = text.trim();
  if (normalized.length < 3) return [];

  const matches: OfflinePatternMatch[] = [];
  for (const rule of TURKISH_PATTERN_RULES) {
    const phrases: string[] = [];
    for (const rx of rule.regexes) {
      const m = normalized.match(rx);
      if (m && m[0]) {
        const clean = m[0].trim();
        if (!phrases.includes(clean)) {
          phrases.push(clean);
        }
      }
    }
    if (phrases.length > 0) {
      matches.push({
        patternId: rule.patternId,
        label: rule.label,
        matchedPhrases: phrases.slice(0, 4),
        psychoNote: rule.psychoNote,
      });
    }
  }
  return matches;
}

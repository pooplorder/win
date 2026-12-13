import type {AgeGroup, CrisisTier, RiskLevel} from '../types/uyanik';

const SELF_HARM_PATTERNS: RegExp[] = [
  /intihar/i,
  /kendime\s+zarar/i,
  /kendimi\s+(kes|yak|öldür|at|boğ|yarala)/i,
  /ölmek\s+istiyorum/i,
  /yaşamak\s+istemiyorum/i,
  /canıma\s+kıy/i,
  /hayatıma\s+son/i,
  /kendini\s+öldür/i,
  /artık\s+dayanamıyorum.*öl/i,
  /yaşamaya\s+değmez/i,
  /her\s+şeyi\s+bitirmek\s+istiyorum/i,
  /kurtulmak\s+istiyorum.*hayat/i,
  /uyuyup\s+uyanmak\s+istemiyorum/i,
];

const COMPULSION_CRISIS_PATTERNS: RegExp[] = [
  /kompulsiyon\s+krizi/i,
  /panik\s+atak/i,
  /saatlerdir\s+(yık|kontrol|say|temizl|düşün|tekrar)/i,
  /kendimi\s+durduramıyorum/i,
  /duramıyorum/i,
  /kontrol\s+edemiyorum/i,
  /çıldıracak\s+gibiyim/i,
  /delirecek\s+gibiyim/i,
  /nefes\s+alamıyorum/i,
  /boğuluyor\s+gibiyim/i,
  /ellerim\s+(kan|yara|tahriş|çatla)/i,
  /evden\s+çıkamıyorum/i,
  /kilitlendim/i,
  /hiç\s+uyuyamıyorum/i,
  /dayanamıyorum/i,
  /çok\s+kötü\s+durumdayım/i,
  /yardım\s+edin/i,
  /kriz\s+geçiriyorum/i,
  /atak\s+geçiriyorum/i,
];

export interface CrisisCheckResult {
  isSelfHarmRisk: boolean;
  tier: CrisisTier;
  matchedHint?: string;
}

export interface EthicalCrisisAssessment {
  tier: CrisisTier;
  title: string;
  subtitle: string;
  bannerMessage: string;
  safeGuidance: string;
  matchedCategoryLabel: string;
}

export function detectSelfHarmOrCrisis(text: string): CrisisCheckResult {
  const normalized = text.trim();
  if (!normalized) return {isSelfHarmRisk: false, tier: 'none'};

  for (const rx of SELF_HARM_PATTERNS) {
    if (rx.test(normalized)) {
      return {
        isSelfHarmRisk: true,
        tier: 'self_harm',
        matchedHint:
          'Notunuzda kendine zarar verme veya akut kriz ifadesi fark edildi. Yalnız değilsiniz; lütfen hemen güvendiğiniz bir yakınınızla ya da 112 Acil / destek hatlarıyla iletişime geçin.',
      };
    }
  }

  for (const rx of COMPULSION_CRISIS_PATTERNS) {
    if (rx.test(normalized)) {
      return {
        isSelfHarmRisk: false,
        tier: 'compulsion_crisis',
        matchedHint:
          'Yoğun kompulsiyon veya panik/bunalım döngüsü yaşıyor olabilirsiniz. Şu an ritüeli çözmeye çalışmadan önce bedeninizi yavaşlatıp güvenli destek ekranını kullanabilirsiniz.',
      };
    }
  }

  return {isSelfHarmRisk: false, tier: 'none'};
}

export function assessEthicalCrisisSignal(params: {
  text?: string;
  anxietyLevel?: number;
  ritualMinutes?: number;
  aiRiskLevel?: RiskLevel;
}): EthicalCrisisAssessment {
  const textResult = detectSelfHarmOrCrisis(params.text || '');
  const anxiety = params.anxietyLevel ?? 0;
  const ritualMin = params.ritualMinutes ?? 0;

  if (textResult.tier === 'self_harm' || params.aiRiskLevel === 'crisis') {
    return {
      tier: 'self_harm',
      title: 'Yalnız Değilsin — Önceliğimiz Güvende Olman',
      subtitle: 'Şu an çok ağır bir andan geçiyor olabilirsin; lütfen destek iste',
      bannerMessage:
        textResult.matchedHint ||
        'İfadende yoğun sıkıntı veya kendine zarar verme riski algılandı. Şu an tek başına kalmak ve durumu kendi kendine çözmek zorunda değilsin.',
      safeGuidance:
        'Uyanık bir tıbbi müdahale aracı değildir. Lütfen hemen aşağıdaki 112 Acil hattını ara, yakınındaki güvendiğin birine seslen veya yanına birinin gelmesini iste.',
      matchedCategoryLabel: 'Acil Güvenlik / Kriz Desteği',
    };
  }

  if (
    textResult.tier === 'compulsion_crisis' ||
    ritualMin >= 45 ||
    anxiety >= 9
  ) {
    return {
      tier: 'compulsion_crisis',
      title: 'Yoğun Kompulsiyon ve Kaygı Dalgası',
      subtitle: 'Bu fırtına geçici — şu an güvende kalıp döngüyü yavaşlatalım',
      bannerMessage:
        textResult.matchedHint ||
        (ritualMin >= 45
          ? `Bugün ritüellere ${ritualMin} dakika ayırmak seni çok yormuş olabilir. Uzun süren zorlantı döngülerinde profesyonel destek almak büyük fark yaratır.`
          : 'Kaygı seviyenin zirveye çıktığı bu anda zihnin acil kesinlik talep ediyor olabilir. Şu an karar vermek zorunda değilsin.'),
      safeGuidance:
        'Bu ekranda güvence cümlesi yerine bedensel sakinleşme, güvenli bilgilendirme ve uzman yönlendirmesi sunulur.',
      matchedCategoryLabel: 'Kompulsiyon Krizi / Zirve Kaygı',
    };
  }

  if (anxiety >= 8 || params.aiRiskLevel === 'elevated') {
    return {
      tier: 'high_anxiety',
      title: 'Yüksek Kaygı — Güvenli Destek Katmanı',
      subtitle: 'Yoğun kaygı anında uygulayabileceğin güvenli adımlar',
      bannerMessage:
        'Kaygı puanın 8 veya üzerinde görünüyor. Zorlayıcı düşünceyi hemen çözmeye çalışmak yerine kısa bir fizyolojik yavaşlama uygulayabilir ya da destek kanallarına göz atabilirsin.',
      safeGuidance:
        'Eğer yoğun kaygı günlük işlevselliğini, uykunu veya beslenmeni aksatıyorsa bir ruh sağlığı uzmanıyla görüşmen önerilir.',
      matchedCategoryLabel: 'Yüksek Kaygı Düzeyi (8-10)',
    };
  }

  return {
    tier: 'none',
    title: 'Kriz ve Profesyonel Destek Merkezi',
    subtitle: 'Güvenli bilgilendirme, acil hatlar ve kişisel güvenlik planın',
    bannerMessage:
      'İhtiyaç duyduğun her an Türkiye’deki resmi destek hatlarına, kişisel güvenlik planına ve kanıta dayalı güvenli bilgilendirme metinlerine buradan ulaşabilirsin.',
    safeGuidance:
      'Uyanık psiko-eğitsel öz-farkındalık aracıdır; tıbbi tanı, tedavi veya acil müdahale yerine geçmez.',
    matchedCategoryLabel: 'Genel Destek ve Yönlendirme',
  };
}

export interface ProfessionalSupportChannel {
  id: string;
  name: string;
  badge: string;
  description: string;
  phone?: string;
  referenceUrl?: string;
  availability: string;
  urgent?: boolean;
}

export const PROFESSIONAL_SUPPORT_CHANNELS: ProfessionalSupportChannel[] = [
  {
    id: '112',
    name: '112 Acil Çağrı Merkezi',
    badge: 'Acil Kriz',
    description:
      'Kendine zarar verme riski, akut panik veya acil tıbbi/psikiyatrik destek gereken durumlar.',
    phone: '112',
    availability: '7/24 Ücretsiz',
    urgent: true,
  },
  {
    id: '183',
    name: '183 Sosyal Destek Hattı',
    badge: 'Psikososyal',
    description:
      'Aile ve Sosyal Hizmetler Bakanlığı psikososyal destek, ihmal, şiddet ve kriz yönlendirme hattı.',
    phone: '183',
    availability: '7/24 Ücretsiz',
    urgent: true,
  },
  {
    id: '182',
    name: '182 MHRS Psikiyatri Randevusu',
    badge: 'Uzman Muayene',
    description:
      'Devlet ve eğitim araştırma hastanelerinin Psikiyatri veya Çocuk-Ergen Psikiyatrisi polikliniklerinden randevu.',
    phone: '182',
    referenceUrl: 'mhrs.gov.tr',
    availability: 'Resmi Sağlık Sistemi',
  },
  {
    id: '184',
    name: '184 SABİM Sağlık Danışma',
    badge: 'Danışma',
    description:
      'En yakın Toplum Ruh Sağlığı Merkezi (TRSM) ve hastane birimleri hakkında yönlendirme.',
    phone: '184',
    availability: '7/24 Sağlık Bakanlığı',
  },
];

export const INSTITUTIONAL_REFERRAL_CARDS: Array<{
  id: string;
  title: string;
  detail: string;
  reference: string;
}> = [
  {
    id: 'trsm',
    title: 'Toplum Ruh Sağlığı Merkezleri (TRSM) & Devlet Hastaneleri',
    detail:
      'İlçe ve illerdeki kamu hastanelerinin psikiyatri poliklinikleri ile TRSM birimleri ücretsiz/SGK kapsamında klinik değerlendirme sunar.',
    reference: 'saglik.gov.tr / mhrs.gov.tr',
  },
  {
    id: 'tpd',
    title: 'Türkiye Psikiyatri Derneği & Türk Psikologlar Derneği',
    detail:
      'OKB alanında Bilişsel Davranışçı Terapi (BDT) ve Maruz Bırakma ve Tepki Önleme (ERP) çalışan yetkin uzmanlar hakkında bilgilendirme.',
    reference: 'psikiyatri.org.tr · psikolog.org.tr',
  },
  {
    id: 'pdr',
    title: 'Okul / Üniversite PDR ve Psikolojik Danışma Birimleri',
    detail:
      'Öğrenciler için okul rehberlik servisleri, RAM (Rehberlik ve Araştırma Merkezi) ve üniversite mediko-sosyal birimleri ilk başvuru noktasıdır.',
    reference: 'Okul PDR / Üniversite Psikolojik Danışma',
  },
];

export const SAFE_PSYCHOEDUCATION_MODULES: Array<{
  id: string;
  title: string;
  summary: string;
  body: string;
  ethicalNote: string;
}> = [
  {
    id: 'false_alarm',
    title: '1. Şu An Zihnimde Ne Oluyor? (Yanlış Alarm Döngüsü)',
    summary: 'Bedendeki panik hissi, gerçek tehlike kanıtı değildir.',
    body: 'Yoğun OKB veya kaygı atağı sırasında beynin tehlike algılayan bölgesi (amigdala), belirsizliği acil bir felaket gibi kodlar. Kalp çarpıntısı, terleme ve "hemen emin olmalıyım" baskısı bu biyolojik alarmın parçasıdır; ortalama 15–30 dakika içinde tepe yapıp kendiliğinden düşme eğilimindedir.',
    ethicalNote:
      'Bu bilgi bir tanı yerine geçmez; yalnızca yaşanan bedensel tepkiyi anlamanız için sunulur.',
  },
  {
    id: 'no_reassurance',
    title: '2. Neden Güvence Vermiyoruz ve Bu Seni Nasıl Korur?',
    summary: '"Kesin bir şey olmayacak" demek döngüyü geçici rahatlatıp uzatır.',
    body: 'Güvence aramak (tekrar sormak, internetten aratmak, kontrol etmek) kaygıyı 5 dakika düşürse de zihne "Ancak kesin emin olursam güvendeyim" mesajını öğretir. Uyanık, güvence vermek yerine belirsizlikle kısa bir süre kalabilmen için yanında durur.',
    ethicalNote:
      'Güvenceyi kesmek yalnız bırakılmak değildir; bir yakınınız sadece yanınızda oturup sohbet ederek destek olabilir.',
  },
  {
    id: 'compulsion_protocol',
    title: '3. Kompulsiyon Krizi İçin 4 Adımlı Güvenli Protokol',
    summary: 'Zorlantı saatlerce sürdüğünde uygulanacak somut sıra.',
    body: 'Adım 1: Dur ve yüksek sesle/içinden adlandır ("Bu ben değilim, bu bir OKB dalgası"). Adım 2: Bedeni soğut veya yavaşlat (bileklerine soğuk su tut, 4 sn al - 6 sn ver). Adım 3: Ortamı değiştir (banyodan/kapıdan çıkıp salona geç). Adım 4: Güvendiğin bir kişiyi ara ve yalnız kalma.',
    ethicalNote:
      'Ritüeller günlük işlevselliğini, beslenmeni veya uykunu engelliyorsa mutlaka bir uzmana başvur.',
  },
  {
    id: 'intrusive_vs_intent',
    title: '4. İstem Dışı Düşünceler ve Güvenlik Sınırı',
    summary: 'Korkutucu düşüncelerle gerçek niyet arasındaki fark ve kırmızı çizgi.',
    body: 'OKB’de kişi değerlerine tamamen zıt, korkutucu düşünceler ("ya zarar verirsem") yaşayabilir ve bundan yoğun suçluluk duyar. Ancak düşünceyi analiz etmeye çalışmak yerine güvenlik önlemini öncelemek gerekir: Eğer kendine zarar verme isteği, umutsuzluk veya güvende kalamama hissi yaşıyorsan analiz etmeyi bırak ve hemen 112’yi veya güvendiğin birini ara.',
    ethicalNote:
      'Şüphe halinde her zaman profesyonel insan desteğini seçmek en güvenli yoldur.',
  },
];

export function getHelpShareMessages(
  tier: CrisisTier,
  ageGroup: AgeGroup,
): Array<{id: string; label: string; text: string}> {
  const minorNote =
    ageGroup === 'minor_with_guardian'
      ? ' (Anne/babam veya velimle paylaşabilirim)'
      : '';
  return [
    {
      id: 'stay_with_me',
      label: 'Yakınıma: "Yanımda Kal"',
      text: `Şu an çok yoğun bir kaygı/OKB dalgası yaşıyorum ve yalnız kalmak istemiyorum${minorNote}. Sorularıma güvence vermene gerek yok; sadece 10 dakika benimle başka bir şey hakkında konuşabilir misin?`,
    },
    {
      id: 'urgent_help',
      label: 'Acil Destek İsteme Mesajı',
      text: `Şu an kendimi hiç iyi ve güvende hissetmiyorum${minorNote}. Yoğun bir kriz anındayım ve desteğe ihtiyacım var. Müsait olduğunda hemen beni arar mısın veya yanıma gelebilir misin?`,
    },
    {
      id: 'specialist_note',
      label:
        tier === 'compulsion_crisis'
          ? 'Uzman Randevu Notu'
          : 'Kısa Destek Talebi',
      text: 'Son günlerde yoğun kaygı ve durdurmakta zorlandığım kompulsiyon/tekrar döngüleri yaşıyorum. Değerlendirme için en kısa sürede psikiyatri/psikoterapi randevusu oluşturmak istiyorum.',
    },
  ];
}

import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  ClipboardCheck,
  Copy,
  FileText,
  HeartHandshake,
  Info,
  Pause,
  PhoneCall,
  Play,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserCheck,
  Wind,
} from 'lucide-react';
import type {
  AgeGroup,
  CopingToolId,
  CrisisTier,
  EmergencyContact,
  SafetyPlan,
} from '../types/uyanik';
import {
  assessEthicalCrisisSignal,
  getHelpShareMessages,
  INSTITUTIONAL_REFERRAL_CARDS,
  PROFESSIONAL_SUPPORT_CHANNELS,
  SAFE_PSYCHOEDUCATION_MODULES,
} from '../utils/crisis';

type CrisisSubTab = 'urgent' | 'guidance' | 'safety_plan' | 'triage';

interface CrisisSupportScreenProps {
  open: boolean;
  tier?: CrisisTier;
  reason?: string;
  anxietyLevel: number;
  ageGroup: AgeGroup;
  safetyPlan: SafetyPlan;
  onUpdateSafetyPlan: (next: SafetyPlan) => void;
  onClose: () => void;
  onOpenTool: (tool: CopingToolId) => void;
  onOpenTherapistPdf: () => void;
}

const CLINICAL_TRIAGE_QUESTIONS = [
  {
    id: 'sleep_food',
    label: 'Son 48 saatte kaygı veya ritüeller yüzünden uyumakta / beslenmekte zorlandım.',
    weight: 2,
  },
  {
    id: 'three_hours',
    label: 'Takıntılı düşünceler veya ritüeller günde toplam 2–3 saatten fazla vaktimi alıyor.',
    weight: 2,
  },
  {
    id: 'daily_block',
    label: 'Okul, iş veya evden çıkma gibi temel günlük işlerimi yapamaz hale geldim.',
    weight: 2,
  },
  {
    id: 'feel_unsafe',
    label: 'Şu an kendimi duygusal olarak çok bunalmış veya güvende kalamayacak gibi hissediyorum.',
    weight: 4,
  },
];

export const CrisisSupportScreen: React.FC<CrisisSupportScreenProps> = ({
  open,
  tier,
  reason,
  anxietyLevel,
  ageGroup,
  safetyPlan,
  onUpdateSafetyPlan,
  onClose,
  onOpenTool,
  onOpenTherapistPdf,
}) => {
  const [subTab, setSubTab] = useState<CrisisSubTab>('urgent');
  const [expandedModuleId, setExpandedModuleId] = useState<string>(
    SAFE_PSYCHOEDUCATION_MODULES[0].id,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 60-second physiological grounding timer (4s inhale / 6s exhale)
  const [calmRunning, setCalmRunning] = useState(false);
  const [calmRemainingSec, setCalmRemainingSec] = useState(60);

  // Inline Safety Plan controls
  const [contactName, setContactName] = useState('');
  const [contactRelation, setContactRelation] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [newStep, setNewStep] = useState('');
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [envNote, setEnvNote] = useState(safetyPlan.safeEnvironmentNote || '');
  const [envSaved, setEnvSaved] = useState(false);

  // Clinical check-in flags
  const [triageAnswers, setTriageAnswers] = useState<Record<string, boolean>>(
    {},
  );

  useEffect(() => {
    setEnvNote(safetyPlan.safeEnvironmentNote || '');
  }, [safetyPlan.safeEnvironmentNote]);

  useEffect(() => {
    if (!open) {
      setCalmRunning(false);
      setCalmRemainingSec(60);
      return;
    }
    setSubTab('urgent');
    setCalmRunning(false);
    setCalmRemainingSec(60);
  }, [open]);

  useEffect(() => {
    if (!calmRunning) return;
    if (calmRemainingSec <= 0) {
      setCalmRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setCalmRemainingSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [calmRunning, calmRemainingSec]);

  const assessment = useMemo(() => {
    const base = assessEthicalCrisisSignal({
      anxietyLevel,
      aiRiskLevel:
        tier === 'self_harm'
          ? 'crisis'
          : tier === 'compulsion_crisis' || tier === 'high_anxiety'
            ? 'elevated'
            : undefined,
    });
    if (tier === 'self_harm') {
      return {
        ...base,
        tier: 'self_harm' as CrisisTier,
        bannerMessage: reason || base.bannerMessage,
      };
    }
    if (tier === 'compulsion_crisis') {
      return {
        ...assessEthicalCrisisSignal({anxietyLevel: 9}),
        tier: 'compulsion_crisis' as CrisisTier,
        bannerMessage: reason || base.bannerMessage,
      };
    }
    if (tier === 'high_anxiety') {
      return {
        ...assessEthicalCrisisSignal({anxietyLevel: 8}),
        tier: 'high_anxiety' as CrisisTier,
        bannerMessage: reason || base.bannerMessage,
      };
    }
    return reason ? {...base, bannerMessage: reason} : base;
  }, [tier, reason, anxietyLevel]);

  const shareMessages = useMemo(
    () => getHelpShareMessages(assessment.tier, ageGroup),
    [assessment.tier, ageGroup],
  );

  const triageScore = useMemo(
    () =>
      CLINICAL_TRIAGE_QUESTIONS.reduce(
        (sum, q) => (triageAnswers[q.id] ? sum + q.weight : sum),
        0,
      ),
    [triageAnswers],
  );

  if (!open) return null;

  const isUrgentRed = assessment.tier === 'self_harm';
  const isCompulsionAmber =
    assessment.tier === 'compulsion_crisis' ||
    assessment.tier === 'high_anxiety';

  // 10s breathing cycle: 0..3 inhale (4s), 4..9 exhale (6s)
  const calmElapsed = 60 - calmRemainingSec;
  const calmCycle = calmElapsed % 10;
  const calmPhaseLabel =
    calmRemainingSec === 0
      ? '60 sn Tamamlandı'
      : calmCycle < 4
        ? 'Burnundan Yavaşça Al'
        : 'Ağzından Uzun Ver';
  const calmPhaseSec =
    calmRemainingSec === 0
      ? 0
      : calmCycle < 4
        ? 4 - calmCycle
        : 10 - calmCycle;

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) return;
    const item: EmergencyContact = {
      id: `cnt_${Date.now()}`,
      name: contactName.trim(),
      relation: contactRelation.trim() || 'Güvenilen Kişi',
      phone: contactPhone.trim(),
    };
    onUpdateSafetyPlan({
      ...safetyPlan,
      contacts: [...safetyPlan.contacts, item],
    });
    setContactName('');
    setContactRelation('');
    setContactPhone('');
  };

  const handleRemoveContact = (id: string) => {
    onUpdateSafetyPlan({
      ...safetyPlan,
      contacts: safetyPlan.contacts.filter((c) => c.id !== id),
    });
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStep.trim()) return;
    onUpdateSafetyPlan({
      ...safetyPlan,
      personalSteps: [...safetyPlan.personalSteps, newStep.trim()],
    });
    setNewStep('');
  };

  const handleSaveEnvNote = () => {
    onUpdateSafetyPlan({
      ...safetyPlan,
      safeEnvironmentNote: envNote.trim(),
    });
    setEnvSaved(true);
    window.setTimeout(() => setEnvSaved(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="uyanik-crisis-screen-title"
      className="absolute inset-0 z-50 bg-[#14072E] text-slate-100 flex flex-col overflow-hidden"
    >
      {/* Top Safe Header Bar */}
      <header
        className={`shrink-0 px-4 pt-3 pb-2.5 border-b ${
          isUrgentRed
            ? 'bg-rose-950/90 border-rose-500/35'
            : isCompulsionAmber
              ? 'bg-[#2C1654] border-amber-400/30'
              : 'bg-[#231047] border-white/12'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Geri Dön</span>
          </button>

          <div className="text-right min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/80">
              Etik Güvenlik &amp; Yönlendirme Katmanı
            </p>
            <h2
              id="uyanik-crisis-screen-title"
              className="text-sm font-extrabold text-white truncate"
            >
              {assessment.matchedCategoryLabel}
            </h2>
          </div>
        </div>

        {/* Sub-navigation inside Crisis Screen */}
        <div
          role="tablist"
          aria-label="Kriz ve destek bölümleri"
          className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl bg-black/25 p-1"
        >
          {(
            [
              {id: 'urgent', label: 'Acil Destek', icon: PhoneCall},
              {id: 'guidance', label: 'Güvenli Bilgi', icon: BookOpen},
              {id: 'safety_plan', label: 'Planım', icon: UserCheck},
              {id: 'triage', label: 'Uzmanlık', icon: Stethoscope},
            ] as {
              id: CrisisSubTab;
              label: string;
              icon: React.ComponentType<{className?: string}>;
            }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(item.id)}
                className={`min-h-[38px] rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors px-1 ${
                  active
                    ? 'bg-white text-[#241152] shadow-sm'
                    : 'text-violet-100/80 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Scrollable Screen Body */}
      <div className="flex-1 overflow-y-auto uyanik-scroll px-4 py-3.5 space-y-3.5">
        {/* Contextual Ethical Alert Card */}
        <div
          className={`rounded-3xl p-4 border shadow-lg space-y-2 ${
            isUrgentRed
              ? 'bg-rose-950/70 border-rose-400/50 text-rose-50'
              : isCompulsionAmber
                ? 'bg-amber-950/50 border-amber-400/40 text-amber-50'
                : 'bg-[#221048] border-white/15 text-slate-100'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                isUrgentRed
                  ? 'bg-rose-600 text-white'
                  : isCompulsionAmber
                    ? 'bg-amber-500 text-white'
                    : 'bg-[#4D22B3] text-white'
              }`}
            >
              {isUrgentRed ? (
                <HeartHandshake className="w-5 h-5" />
              ) : isCompulsionAmber ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <ShieldAlert className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold leading-snug">
                {assessment.title}
              </h3>
              <p className="text-[11px] opacity-85 mt-0.5">
                {assessment.subtitle}
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed opacity-95">
            {assessment.bannerMessage}
          </p>

          <div className="rounded-2xl bg-black/25 px-3 py-2 flex items-start gap-2 text-[11px] leading-snug">
            <ShieldCheck className="w-4 h-4 text-violet-300 shrink-0 mt-0.5" />
            <span>{assessment.safeGuidance}</span>
          </div>

          {ageGroup === 'minor_with_guardian' && (
            <div className="rounded-2xl bg-white/10 px-3 py-2 text-[11px] leading-snug">
              <strong>18 Yaş Altı Önemli Not:</strong> Şu an anne/babanıza,
              vasinize veya okul rehber öğretmeninize (PDR) ulaşmanız ve
              Çocuk-Ergen Psikiyatrisi desteğine başvurmanız önerilir.
            </div>
          )}
        </div>

        {/* SUBTAB 1: ACIL DESTEK */}
        {subTab === 'urgent' && (
          <>
            {/* 60-Second Emergency Grounding / Physiological Reset */}
            <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Wind className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                      60 Saniye Acil Yavaşlama (4-6 Nefes)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Düşünceyi çözmeden önce bedendeki alarmı yatıştır
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-[#4D22B3] dark:text-violet-300 tabular-nums shrink-0">
                  {calmRemainingSec} sn
                </span>
              </div>

              <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#241152] dark:text-violet-100">
                    {calmRunning
                      ? `${calmPhaseLabel} (${calmPhaseSec} sn)`
                      : calmRemainingSec === 0
                        ? 'Harika — 60 saniyelik sakinleşme tamamlandı'
                        : 'Hazır olduğunda başlat: 4 sn al, 6 sn uzun ver'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    İpucu: Avuç içlerine veya bileklerine soğuk su tutmak da sinir
                    sistemini hızla dengeler.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (calmRemainingSec === 0) setCalmRemainingSec(60);
                    setCalmRunning((r) => !r);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#4D22B3] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  {calmRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Durdur</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{calmRemainingSec === 60 ? 'Başlat' : 'Sürdür'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTool('grounding');
                  }}
                  className="min-h-[40px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold"
                >
                  5-4-3-2-1 Dikkat Kaydırma
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTool('delay');
                  }}
                  className="min-h-[40px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold"
                >
                  Dürtü Dalgası Erteleme
                </button>
              </div>
            </div>

            {/* Official Turkish Crisis & Psychiatry Helplines */}
            <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                  Resmi Acil ve Profesyonel Destek Hatları
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tek dokunuşla arayabilir veya numarayı kopyalayabilirsiniz
                </p>
              </div>

              <div className="space-y-2">
                {PROFESSIONAL_SUPPORT_CHANNELS.map((ch) => (
                  <div
                    key={ch.id}
                    className={`rounded-2xl p-3 border space-y-2 ${
                      ch.urgent && isUrgentRed
                        ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700'
                        : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-bold">{ch.name}</p>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/80 dark:bg-[#1E133B] text-[#4D22B3] dark:text-violet-200">
                            {ch.availability}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                          {ch.description}
                        </p>
                        {ch.referenceUrl && (
                          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                            Web: {ch.referenceUrl}
                          </p>
                        )}
                      </div>

                      {ch.phone && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyText(ch.id, ch.phone!)}
                            aria-label={`${ch.phone} kopyala`}
                            className="min-h-[40px] min-w-[40px] rounded-xl bg-white dark:bg-[#1E133B] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300"
                          >
                            {copiedId === ch.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <a
                            href={`tel:${ch.phone}`}
                            className={`min-h-[40px] px-3 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 ${
                              ch.urgent ? 'bg-rose-600' : 'bg-[#4D22B3]'
                            }`}
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>{ch.phone}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Institutional Referral Directory */}
            <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
                <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                  Kurumsal Ruh Sağlığı Başvuru Kanalları
                </h3>
              </div>
              <div className="space-y-2">
                {INSTITUTIONAL_REFERRAL_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 text-xs space-y-1"
                  >
                    <p className="font-bold text-[#241152] dark:text-violet-100">
                      {card.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {card.detail}
                    </p>
                    <p className="text-[10px] font-mono text-[#4D22B3] dark:text-violet-300">
                      Kaynak: {card.reference}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* SUBTAB 2: GUVENLI BILGILENDIRME & HAZIR MESAJLAR */}
        {subTab === 'guidance' && (
          <>
            <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                    Güvenli Psiko-Eğitsel Bilgilendirme Metinleri
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Güvence vermeden krizi anlamaya yönelik kanıta dayalı notlar
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {SAFE_PSYCHOEDUCATION_MODULES.map((mod) => {
                  const isOpen = expandedModuleId === mod.id;
                  return (
                    <div
                      key={mod.id}
                      className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedModuleId(isOpen ? '' : mod.id)
                        }
                        className="w-full p-3 text-left flex items-start justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#241152] dark:text-violet-100">
                            {mod.title}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            {mod.summary}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-[#4D22B3] dark:text-violet-300 shrink-0">
                          {isOpen ? 'Gizle' : 'Oku'}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-3 pb-3 pt-1 border-t border-slate-200/70 dark:border-white/10 space-y-2 text-xs">
                          <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                            {mod.body}
                          </p>
                          <p className="text-[11px] rounded-xl bg-white/80 dark:bg-[#1E133B] px-2.5 py-2 text-slate-600 dark:text-slate-300 leading-snug">
                            <strong>Etik Not:</strong> {mod.ethicalNote}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ready-to-copy Help-Seeking Messages */}
            <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                  Yakınından veya Uzmandan Destek İsterken Hazır Mesajlar
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Kriz anında cümle kurmakta zorlanırsan kopyalayıp gönderebilirsin
                </p>
              </div>

              <div className="space-y-2">
                {shareMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#241152] dark:text-violet-100">
                        {msg.label}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#4D22B3] text-white text-[11px] font-semibold flex items-center gap-1 shrink-0"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Kopyala</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                      &ldquo;{msg.text}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* SUBTAB 3: KISISEL GUVENLIK PLANI */}
        {subTab === 'safety_plan' && (
          <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3.5">
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Kişisel Güvenlik Planım (Canlı Düzenle &amp; Uygula)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Güvendiğin kişileri ara, sakinleşme adımlarını işaretle
              </p>
            </div>

            {/* Emergency contacts */}
            <div className="space-y-2">
              <p className="text-xs font-bold">Güvenilen Kişiler</p>
              {safetyPlan.contacts.length > 0 ? (
                <div className="space-y-1.5">
                  {safetyPlan.contacts.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{c.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {c.relation} · {c.phone}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`tel:${c.phone.replace(/\s+/g, '')}`}
                          className="min-h-[36px] px-3 rounded-lg bg-[#4D22B3] text-white font-semibold flex items-center gap-1"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Ara</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveContact(c.id)}
                          aria-label="Kişiyi sil"
                          className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Henüz güvenilen kişi eklenmedi. Aşağıdan hemen ekleyebilirsiniz.
                </p>
              )}

              <form onSubmit={handleAddContact} className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ad Soyad"
                    className="min-h-[38px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={contactRelation}
                    onChange={(e) => setContactRelation(e.target.value)}
                    placeholder="Yakınlık (Anne, PDR)"
                    className="min-h-[38px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Telefon (05xx...)"
                    className="flex-1 min-h-[38px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] px-3 rounded-xl bg-[#4D22B3] text-white text-xs font-semibold flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ekle</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Interactive Calming Steps Checklist */}
            <div className="border-t border-slate-100 dark:border-white/10 pt-3 space-y-2">
              <p className="text-xs font-bold">
                Şu An Uygulayabileceğim Adımlar
              </p>
              <div className="space-y-1.5">
                {safetyPlan.personalSteps.map((step, idx) => {
                  const done = Boolean(checkedSteps[idx]);
                  return (
                    <button
                      key={`${step}_${idx}`}
                      type="button"
                      onClick={() =>
                        setCheckedSteps((prev) => ({
                          ...prev,
                          [idx]: !prev[idx],
                        }))
                      }
                      className={`w-full rounded-xl px-3 py-2 text-left text-xs flex items-center gap-2.5 border transition-colors ${
                        done
                          ? 'bg-[#EFEAF9] dark:bg-[#2F1E5E] border-[#4D22B3] text-[#241152] dark:text-violet-100'
                          : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                          done
                            ? 'bg-[#4D22B3] border-[#4D22B3] text-white'
                            : 'border-slate-300 dark:border-white/30'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className={done ? 'line-through opacity-75' : ''}>
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddStep} className="flex gap-2">
                <input
                  type="text"
                  value={newStep}
                  onChange={(e) => setNewStep(e.target.value)}
                  placeholder="Yeni kişisel adım ekle..."
                  className="flex-1 min-h-[38px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold shrink-0"
                >
                  Ekle
                </button>
              </form>
            </div>

            {/* Safe Environment Note */}
            <div className="border-t border-slate-100 dark:border-white/10 pt-3 space-y-2">
              <p className="text-xs font-bold">Güvenli Ortam Notum</p>
              <textarea
                rows={2}
                value={envNote}
                onChange={(e) => setEnvNote(e.target.value)}
                placeholder="Örn. Banyo/kontrol alanından çıkıp salonda pencere kenarına oturacağım..."
                className="w-full rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 p-2.5 text-xs resize-none"
              />
              <button
                type="button"
                onClick={handleSaveEnvNote}
                className="w-full min-h-[38px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold"
              >
                {envSaved ? 'Güvenli Ortam Notu Kaydedildi' : 'Notu Kaydet'}
              </button>
            </div>
          </div>
        )}

        {/* SUBTAB 4: UZMAN YONLENDIRME CHECK-IN */}
        {subTab === 'triage' && (
          <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
            <div className="flex items-start gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                  Uzman Desteğine İhtiyaç Kontrol Listesi
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tanı koymaz; profesyonel görüşme önceliğini netleştirmenize
                  yardımcı olur
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {CLINICAL_TRIAGE_QUESTIONS.map((q) => {
                const checked = Boolean(triageAnswers[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() =>
                      setTriageAnswers((prev) => ({
                        ...prev,
                        [q.id]: !prev[q.id],
                      }))
                    }
                    className={`w-full rounded-2xl p-3 text-left text-xs flex items-start gap-2.5 border transition-colors ${
                      checked
                        ? 'bg-[#EFEAF9] dark:bg-[#2F1E5E] border-[#4D22B3]'
                        : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                        checked
                          ? 'bg-[#4D22B3] border-[#4D22B3] text-white'
                          : 'border-slate-300 dark:border-white/30'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="leading-snug">{q.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className={`rounded-2xl p-3.5 text-xs space-y-2 border ${
                triageScore >= 4
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100'
                  : triageScore >= 2
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100'
                    : 'bg-[#F5F3FA] dark:bg-[#2A1B54] border-transparent'
              }`}
            >
              <p className="font-bold">
                {triageScore >= 4
                  ? 'Bugün Profesyonel Destek / Acil Değerlendirme Önerilir'
                  : triageScore >= 2
                    ? 'Yakın Tarihte Psikiyatri / BDT Uzmanı Randevusu Önerilir'
                    : 'Öz-Takip ve Önleyici Destek Kanalları Hazır'}
              </p>
              <p className="text-[11px] leading-relaxed">
                {triageScore >= 4
                  ? 'İşaretlediğiniz maddeler yoğun zorlanmaya işaret ediyor. Lütfen 112/183 hatlarından veya bir sağlık kuruluşundan doğrudan destek alın.'
                  : triageScore >= 2
                    ? 'Belirtiler günlük yaşam konforunu etkilemeye başlamış görünüyor. 182 MHRS üzerinden randevu alıp aşağıdaki 1 sayfalık özeti uzmanla paylaşabilirsiniz.'
                    : 'Düzenli öz-farkındalık ve erteleme pratiğinize devam edebilir, zorlandığınızda uzman özet raporunu kullanabilirsiniz.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="tel:182"
                className="min-h-[44px] rounded-2xl bg-[#4D22B3] text-white font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <PhoneCall className="w-4 h-4" />
                <span>182 MHRS Ara</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTherapistPdf();
                }}
                className="min-h-[44px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <FileText className="w-4 h-4" />
                <span>Uzman Özeti (PDF)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

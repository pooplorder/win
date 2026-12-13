import React, {useMemo, useState} from 'react';
import {
  BookOpen,
  PhoneCall,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {AWARENESS_QUOTES} from '../data/quotes';
import type {EmergencyContact, SafetyPlan} from '../types/uyanik';

interface ResourcesTabProps {
  safetyPlan: SafetyPlan;
  onUpdateSafetyPlan: (next: SafetyPlan) => void;
  onOpenScope: () => void;
  onOpenCrisis: () => void;
}

export const ResourcesTab: React.FC<ResourcesTabProps> = ({
  safetyPlan,
  onUpdateSafetyPlan,
  onOpenScope,
  onOpenCrisis,
}) => {
  const [query, setQuery] = useState('');
  const [showAllQuotes, setShowAllQuotes] = useState(false);

  // Personal Safety Plan form state
  const [contactName, setContactName] = useState('');
  const [contactRelation, setContactRelation] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [newStep, setNewStep] = useState('');
  const [showFamilyGuide, setShowFamilyGuide] = useState(false);
  const [showOcdInfo, setShowOcdInfo] = useState(true);

  const filteredQuotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return AWARENESS_QUOTES;
    return AWARENESS_QUOTES.filter(
      (item) =>
        item.textTr.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q),
    );
  }, [query]);

  const visibleQuotes = showAllQuotes
    ? filteredQuotes
    : filteredQuotes.slice(0, 6);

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

  const handleRemoveStep = (idx: number) => {
    onUpdateSafetyPlan({
      ...safetyPlan,
      personalSteps: safetyPlan.personalSteps.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-4 pb-3">
      {/* Scope & Crisis */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
          Kapsam, Etik ve Güvenli Destek
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Uyanık, psiko-eğitsel öz-farkındalık ve bilimsel takip amacıyla
          tasarlanmıştır. Tıbbi tanı veya terapi yerine geçmez; yapay zekâ
          yanıtları güvence döngüsünü beslemeyecek şekilde kısıtlanmıştır.
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenScope}
            className="min-h-[44px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Sınır Metni</span>
          </button>
          <button
            type="button"
            onClick={onOpenCrisis}
            className="min-h-[44px] rounded-2xl bg-amber-100 text-amber-900 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Yalnız Değilsin</span>
          </button>
        </div>
      </div>

      {/* OKB Nedir? Psycho-Educational Guide */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                OKB Nedir?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Döngü, görünmez zorlantılar ve bilimsel yaklaşım
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowOcdInfo((v) => !v)}
            className="min-h-[40px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold shrink-0"
          >
            {showOcdInfo ? 'Gizle' : 'Oku'}
          </button>
        </div>

        {showOcdInfo && (
          <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed pt-1 border-t border-slate-100 dark:border-white/10">
            <p>
              <strong>Obsesif-Kompulsif Bozukluk (OKB)</strong>, kişinin
              istemediği hâlde zihnine gelen ve yoğun kaygı oluşturan
              düşünceler (<strong>obsesyon</strong>) ile bu kaygıyı azaltmak
              için yapılan tekrarlayıcı davranış veya zihinsel eylemlerden (
              <strong>kompulsiyon</strong>) oluşan bir döngüdür.
            </p>
            <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 space-y-1.5">
              <p className="font-semibold text-[#241152] dark:text-violet-200">
                OKB Döngüsü Nasıl İşler?
              </p>
              <p>
                Tetikleyici → İstenmeyen düşünce (obsesyon) → Yüksek kaygı →
                Ritüel / kaçınma / güvence arama → Kısa süreli rahatlama →
                Şüphenin daha güçlü geri dönmesi.
              </p>
            </div>
            <p>
              <strong>Sadece temizlik veya düzen değildir:</strong> Birçok
              zorlantı dışarıdan görünmez; zihinde sayı sayma, aynı olayı
              tekrar analiz etme, kötü bir düşünceyi &ldquo;iyi&rdquo; bir
              düşünceyle silmeye çalışma veya sürekli başkalarından onay
              (güvence) isteme de kompulsiyon olabilir.
            </p>
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 p-3 space-y-1 text-amber-950 dark:text-amber-100">
              <p className="font-semibold">
                Türkiye Bağlamı: Dinî ve Ahlaki Temalar (&ldquo;Vesvese&rdquo;)
              </p>
              <p className="text-[11px] leading-snug">
                Abdest, temizlik, günah veya istenmeyen dinî/ahlaki düşünceler
                yaygın OKB temaları arasında görülebilir. Bu uygulama hiçbir
                dinî hüküm veya fetva vermez; bu alandaki zorlayıcı düşünceler
                için klinik psikolog / psikiyatrist değerlendirmesi önerilir.
              </p>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Bilimsel olarak en etkili yaklaşımlar arasında{' '}
              <strong>Bilişsel Davranışçı Terapi (BDT)</strong> ve özellikle{' '}
              <strong>Maruz Bırakma ve Tepki Önleme (ERP)</strong> yer alır.
              Zorlantılar günlük yaşamınızı, okulunuzu veya uykunuzu
              etkiliyorsa bir ruh sağlığı uzmanına başvurmak en güvenli adımdır.
            </p>
          </div>
        )}
      </div>

      {/* Personal Safety Plan Builder */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Kişisel Güvenlik Planım
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kriz veya yoğun zorlantı anında aranacak kişiler ve kendi adımlarınız
          </p>
        </div>

        {safetyPlan.contacts.length > 0 && (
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
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={`tel:${c.phone.replace(/\s+/g, '')}`}
                    aria-label={`${c.name} ara`}
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-[#4D22B3] text-white flex items-center justify-center"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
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
        )}

        <form onSubmit={handleAddContact} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Ad Soyad"
              className="min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
            />
            <input
              type="text"
              value={contactRelation}
              onChange={(e) => setContactRelation(e.target.value)}
              placeholder="Yakınlık (Anne, PDR vb.)"
              className="min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Telefon (05xx...)"
              className="flex-1 min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
            />
            <button
              type="submit"
              className="min-h-[40px] px-3 rounded-xl bg-[#4D22B3] text-white text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Kişi Ekle</span>
            </button>
          </div>
        </form>

        <div className="border-t border-slate-100 dark:border-white/10 pt-2.5 space-y-2">
          <p className="text-xs font-semibold">Baş Etme Adımlarım</p>
          <ul className="space-y-1.5">
            {safetyPlan.personalSteps.map((step, idx) => (
              <li
                key={idx}
                className="rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] px-3 py-2 text-xs flex items-center justify-between gap-2"
              >
                <span className="leading-snug">{step}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveStep(idx)}
                  aria-label="Adımı sil"
                  className="text-slate-400 hover:text-rose-600 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={handleAddStep} className="flex gap-2">
            <input
              type="text"
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              placeholder="Yeni sakinleşme adımım..."
              className="flex-1 min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs"
            />
            <button
              type="submit"
              className="min-h-[40px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold shrink-0"
            >
              Ekle
            </button>
          </form>
        </div>
      </div>

      {/* Family Psychoeducation Guide */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                Aile ve Yakınlar İçin Rehber
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Güvence ve ritüel uyumunu azaltma ilkeleri
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowFamilyGuide((v) => !v)}
            className="min-h-[40px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold shrink-0"
          >
            {showFamilyGuide ? 'Gizle' : 'Oku'}
          </button>
        </div>

        {showFamilyGuide && (
          <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed pt-1 border-t border-slate-100 dark:border-white/10">
            <p>
              OKB’de yakınların &ldquo;Evet ellerin temiz&rdquo; veya
              &ldquo;Kapıyı senin yerine ben kontrol ettim&rdquo; demesi kısa
              süreli rahatlama sağlar; ancak buna{' '}
              <strong>aile uyumu (family accommodation)</strong> denir ve
              belirtileri uzun vadede güçlendirir.
            </p>
            <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 space-y-1.5">
              <p className="font-semibold text-[#241152] dark:text-violet-200">
                Kaçınılacak Yaklaşım vs. Destekleyici Yaklaşım
              </p>
              <p>
                <strong>Kaçının:</strong> &ldquo;Söz veriyorum kötü bir şey
                olmayacak, bir kez daha bakayım.&rdquo;
              </p>
              <p>
                <strong>Deneyin:</strong> &ldquo;Şu an kaygının çok yüksek
                olduğunu görüyorum, senin yanındayım; ama OKB’nin istediği
                onayı vermeden birlikte 5 dakika bekleyelim.&rdquo;
              </p>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Not: Sınır koyarken yargılayıcı veya sert olmadan, önceden sakin
              bir zamanda ortak anlaşma yapmak ve bir ruh sağlığı uzmanıyla
              ilerlemek önerilir.
            </p>
          </div>
        )}
      </div>

      {/* Curated Turkish OCD Awareness Quotes Library */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Farkındalık ve Cesaret Sözleri
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {AWARENESS_QUOTES.length} seçilmiş Türkçe alıntı
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Söz veya yazar ara..."
            className="w-full min-h-[42px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 pl-9 pr-3 text-xs"
          />
        </div>

        {visibleQuotes.length === 0 ? (
          <p className="text-xs text-slate-500 py-3 text-center">
            Aramanızla eşleşen söz bulunamadı.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {visibleQuotes.map((item) => (
              <blockquote key={item.id} className="py-2.5 first:pt-1 last:pb-1">
                <p className="text-xs leading-relaxed">
                  &ldquo;{item.textTr}&rdquo;
                </p>
                <footer className="mt-1 text-[11px] font-semibold text-[#4D22B3] dark:text-violet-300">
                  — {item.author}
                </footer>
              </blockquote>
            ))}
          </div>
        )}

        {filteredQuotes.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllQuotes((v) => !v)}
            className="w-full min-h-[42px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 font-semibold text-xs"
          >
            {showAllQuotes
              ? 'Daha Az Göster'
              : `Tümünü Göster (${filteredQuotes.length})`}
          </button>
        )}
      </div>
    </div>
  );
};

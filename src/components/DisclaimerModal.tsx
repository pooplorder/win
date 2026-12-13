import React, {useState} from 'react';
import {Check, ShieldCheck, X} from 'lucide-react';
import type {AgeGroup} from '../types/uyanik';
import {UyanikEyeMark} from './UyanikLogo';

interface DisclaimerModalProps {
  open: boolean;
  isFirstRun: boolean;
  participantCode: string;
  initialAgeGroup: AgeGroup;
  onAccept: (ageGroup: AgeGroup) => void;
  onClose?: () => void;
}

export const DisclaimerModal: React.FC<DisclaimerModalProps> = ({
  open,
  isFirstRun,
  participantCode,
  initialAgeGroup,
  onAccept,
  onClose,
}) => {
  const [voluntaryChecked, setVoluntaryChecked] = useState(!isFirstRun);
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(initialAgeGroup);

  if (!open) return null;

  const canProceed = !isFirstRun || voluntaryChecked;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="uyanik-scope-title"
      className="absolute inset-0 z-50 bg-[#150731]/92 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="w-full max-h-[92%] overflow-y-auto uyanik-scroll rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#431E85] dark:text-violet-300">
            <UyanikEyeMark className="w-9 h-7" />
            <div>
              <h2
                id="uyanik-scope-title"
                className="text-base font-bold tracking-tight"
              >
                KVKK Aydınlatma, Onam ve Kapsam
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uyanık · TÜBİTAK 2204-A Öz-Farkındalık Araştırma Prototipi
              </p>
            </div>
          </div>
          {!isFirstRun && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 border border-[#E5DFF5] dark:border-white/10">
            <p className="font-semibold text-xs text-[#2E1663] dark:text-violet-200">
              1. Tıbbi Tanı veya Tedavi Aracı Değildir &amp; Güvence Vermeme
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Uyanık, OKB öz-farkındalık ve erteleme becerisi pratiği için
              tasarlanmıştır; hekim veya psikolog muayenesinin yerini almaz.
              Yapay zekâ ve kural tabanlı analiz katmanı güvence cümleleri
              üretmez, düşünce kalıbını adlandırıp ertelemeye yönlendirir.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 border border-[#E5DFF5] dark:border-white/10">
            <p className="font-semibold text-xs text-[#2E1663] dark:text-violet-200">
              2. KVKK Aydınlatma Metni ve Anonim Saklama
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Sizden ad, soyad, e-posta veya kimlik bilgisi talep edilmez.
              Kayıtlar yalnızca cihazınızın yerel belleğinde (isteğe bağlı
              AES-GCM şifreli) saklanır ve{' '}
              <span className="font-mono font-semibold text-[#431E85] dark:text-violet-300">
                {participantCode}
              </span>{' '}
              koduyla anonimleştirilir. Dilediğiniz an Ayarlar &gt; Verileri Sil
              düğmesiyle tüm kayıtları silerek çalışmadan çekilebilirsiniz.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-3 border border-[#E5DFF5] dark:border-white/10 space-y-2">
            <p className="font-semibold text-xs text-[#2E1663] dark:text-violet-200">
              3. Yaşa Uygunluk ve Gönüllü Katılım Onamı
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => setAgeGroup('adult')}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-left text-xs font-medium border transition-colors ${
                  ageGroup === 'adult'
                    ? 'bg-[#4D22B3] border-[#4D22B3] text-white'
                    : 'bg-white dark:bg-[#1E133B] border-slate-200 dark:border-white/10'
                }`}
              >
                18 yaş ve üzeriyim — Kendi gönüllü onamımla katılıyorum
              </button>
              <button
                type="button"
                onClick={() => setAgeGroup('minor_with_guardian')}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-left text-xs font-medium border transition-colors ${
                  ageGroup === 'minor_with_guardian'
                    ? 'bg-[#4D22B3] border-[#4D22B3] text-white'
                    : 'bg-white dark:bg-[#1E133B] border-slate-200 dark:border-white/10'
                }`}
              >
                18 yaş altındayım — Veli/vasi bilgisi ve okul/etik kurul onayı kapsamındayım
              </button>
            </div>
            {ageGroup === 'minor_with_guardian' && (
              <p className="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 rounded-xl p-2 leading-snug">
                Bilimsel araştırma etiği gereği 18 yaş altı katılımcılar için
                yazılı veli onam formu ve okul/etik kurul izni ayrıca alınmalıdır.
              </p>
            )}
          </div>

          {isFirstRun && (
            <button
              type="button"
              onClick={() => setVoluntaryChecked((v) => !v)}
              className="w-full rounded-2xl border border-slate-200 dark:border-white/15 p-3 text-left flex items-start gap-2.5 text-xs"
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                  voluntaryChecked
                    ? 'bg-[#4D22B3] border-[#4D22B3] text-white'
                    : 'border-slate-300 dark:border-white/30'
                }`}
              >
                {voluntaryChecked && <Check className="w-3.5 h-3.5" />}
              </span>
              <span className="leading-relaxed">
                KVKK aydınlatma metnini okudum; katılımımın tamamen gönüllü
                olduğunu, verilerin yalnızca cihazda anonim işlendiğini ve
                istediğim an çekilebileceğimi onaylıyorum.
              </span>
            </button>
          )}
        </div>

        <div className="mt-4">
          <button
            type="button"
            disabled={!canProceed}
            onClick={() => onAccept(ageGroup)}
            className="w-full min-h-[48px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] disabled:opacity-45 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {isFirstRun
                ? 'Onaylıyorum ve Devam Et'
                : 'Kapsamı Onayla ve Kapat'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};


import React, {useState} from 'react';
import {Fingerprint, Lock, Unlock} from 'lucide-react';
import {UyanikEyeMark} from './UyanikLogo';

interface LockScreenProps {
  hasBiometric: boolean;
  onUnlockWithPin: (pin: string) => Promise<boolean>;
  onUnlockWithBiometric: () => Promise<boolean>;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  hasBiometric,
  onUnlockWithPin,
  onUnlockWithBiometric,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) {
      setError('Lütfen en az 4 haneli PIN kodunuzu girin.');
      return;
    }
    setBusy(true);
    setError(null);
    const ok = await onUnlockWithPin(pin);
    setBusy(false);
    if (!ok) {
      setError('PIN kodu hatalı. Tekrar deneyin.');
      setPin('');
    }
  };

  const handleBiometric = async () => {
    setBusy(true);
    setError(null);
    const ok = await onUnlockWithBiometric();
    setBusy(false);
    if (!ok) {
      setError('Biyometrik doğrulama tamamlanamadı. PIN ile giriş yapabilirsiniz.');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-5">
      <div className="w-full rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-6 shadow-2xl space-y-4 text-center">
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-300 flex items-center justify-center mb-2">
            <UyanikEyeMark className="w-9 h-7" />
          </div>
          <h2 className="text-lg font-extrabold tracking-tight">
            Uyanık Kilitli
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Şifrelenmiş yerel kayıtlarınıza erişmek için PIN kodunuzu girin
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="PIN (4–8 rakam)"
              className="w-full min-h-[48px] rounded-2xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 pl-10 pr-4 text-center font-mono text-base tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-[#4D22B3]/40"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] text-white font-semibold text-xs flex items-center justify-center gap-2"
          >
            <Unlock className="w-4 h-4" />
            <span>Kilidi Aç</span>
          </button>
        </form>

        {hasBiometric && (
          <button
            type="button"
            disabled={busy}
            onClick={handleBiometric}
            className="w-full min-h-[46px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-2"
          >
            <Fingerprint className="w-4 h-4" />
            <span>Biyometrik Doğrulama ile Aç</span>
          </button>
        )}
      </div>
    </div>
  );
};

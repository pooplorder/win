import React, {useState} from 'react';
import {
  CheckCircle2,
  Download,
  FileArchive,
  Globe,
  Loader2,
  Lock,
  RefreshCw,
  Server,
  Smartphone,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_APK_API_BASE,
  getEffectiveApkApiBase,
  getSavedApiBaseUrl,
  isPackagedAppContext,
  resolveApiUrl,
  setSavedApiBaseUrl,
} from '../utils/api';

interface ApkTabProps {
  onLockApkTab: () => void;
}

export const ApkTab: React.FC<ApkTabProps> = ({onLockApkTab}) => {
  const [apkZipLoading, setApkZipLoading] = useState(false);
  const [playZipLoading, setPlayZipLoading] = useState(false);
  const [iosZipLoading, setIosZipLoading] = useState(false);
  const [winZipLoading, setWinZipLoading] = useState(false);
  const [macZipLoading, setMacZipLoading] = useState(false);
  const [htmlLoading, setHtmlLoading] = useState(false);
  const [zipMsg, setZipMsg] = useState<string | null>(null);

  const [apiBaseInput, setApiBaseInput] = useState(() => getSavedApiBaseUrl());
  const [apiTestStatus, setApiTestStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [apiTesting, setApiTesting] = useState(false);

  const isPackaged = isPackagedAppContext();
  const hasCryptoSubtle =
    typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
  const hasLocalStorage =
    typeof window !== 'undefined' && Boolean(window.localStorage);
  const effectiveApiBase = getEffectiveApkApiBase();

  const handleSaveApiBase = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedApiBaseUrl(apiBaseInput);
    setApiTestStatus({
      ok: true,
      message: apiBaseInput.trim()
        ? `Uzak sunucu adresi kaydedildi: ${apiBaseInput.trim()}`
        : `Varsayılan sunucu adresine dönüldü: ${DEFAULT_APK_API_BASE}`,
    });
  };

  const handleTestHealth = async () => {
    setApiTesting(true);
    setApiTestStatus(null);
    const target = `${(apiBaseInput.trim() || effectiveApiBase).replace(/\/+$/, '')}/api/health`;
    try {
      const res = await fetch(target);
      if (!res.ok) {
        setApiTestStatus({
          ok: false,
          message: `Sunucu yanıtı: HTTP ${res.status}`,
        });
        return;
      }
      const data = (await res.json()) as {
        status?: string;
        provider?: string;
        configured?: boolean;
      };
      setApiTestStatus({
        ok: data.status === 'ok',
        message: `Bağlantı başarılı (${data.provider || 'sunucu'}, AI hazır: ${data.configured ? 'Evet' : 'Hayır'}).`,
      });
    } catch {
      setApiTestStatus({
        ok: false,
        message:
          'Sunucuya ulaşılamadı. URL adresini kontrol edin (yerel özellikler internetsiz çalışmaya devam eder).',
      });
    } finally {
      setApiTesting(false);
    }
  };

  const anyExportLoading =
    apkZipLoading ||
    playZipLoading ||
    iosZipLoading ||
    winZipLoading ||
    macZipLoading ||
    htmlLoading;

  const handleDownloadBundleZip = async (
    kind: 'apk' | 'play' | 'ios' | 'win' | 'mac' | 'html',
  ) => {
    setZipMsg(null);
    if (kind === 'apk') setApkZipLoading(true);
    else if (kind === 'ios') setIosZipLoading(true);
    else if (kind === 'win') setWinZipLoading(true);
    else if (kind === 'mac') setMacZipLoading(true);
    else if (kind === 'html') setHtmlLoading(true);
    else setPlayZipLoading(true);

    const endpointMap: Record<typeof kind, string> = {
      apk: '/api/export-apk-bundle',
      ios: '/api/export-ios-bundle',
      play: '/api/export-play-bundle',
      win: '/api/export-windows-exe-bundle',
      mac: '/api/export-macos-dmg-bundle',
      html: '/api/export-online-html',
    };
    const filenameMap: Record<typeof kind, string> = {
      apk: 'uyanik-apk-paketi.zip',
      ios: 'uyanik-ios-ipa-paketi.zip',
      play: 'uyanik-google-play-paketi.zip',
      win: 'uyanik-windows-exe-paketi.zip',
      mac: 'uyanik-macos-dmg-paketi.zip',
      html: 'uyanik-online-cache.html',
    };
    const messageMap: Record<typeof kind, string> = {
      apk: 'uyanik-apk-paketi.zip indirildi (göreceli ./ yolları, Capacitor v6 betikleri, hazır dist/ ve GitHub Actions iş akışı dâhil).',
      ios: 'uyanik-ios-ipa-paketi.zip indirildi (yeni repo için temiz Capacitor iOS v6 yapısı, ExportOptions.plist ve macos-latest GitHub Actions IPA iş akışı dâhil).',
      play: 'uyanik-google-play-paketi.zip indirildi (kaynak kodlar, Capacitor AAB betikleri ve mağaza metinleri dâhil).',
      win: 'uyanik-windows-exe-paketi.zip indirildi (Electron + NSIS setuplı EXE kurulum betiği ve windows-latest GitHub Actions iş akışı dâhil).',
      mac: 'uyanik-macos-dmg-paketi.zip indirildi (Electron macOS DMG derleme betiği ve macos-latest GitHub Actions iş akışı dâhil).',
      html: 'uyanik-online-cache.html indirildi (tüm CSS/JS gömülü tek dosya HTML, Cache API ve localStorage önbellek saklama destekli).',
    };

    try {
      const res = await fetch(resolveApiUrl(endpointMap[kind]));
      if (!res.ok) {
        setZipMsg('Paket indirilemedi. Lütfen tekrar deneyin.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filenameMap[kind];
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setZipMsg(messageMap[kind]);
    } catch {
      setZipMsg('Sunucuya bağlanılamadı.');
    } finally {
      setApkZipLoading(false);
      setPlayZipLoading(false);
      setIosZipLoading(false);
      setWinZipLoading(false);
      setMacZipLoading(false);
      setHtmlLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-3">
      {/* Header + Lock button */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <Smartphone className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-[#241152] dark:text-violet-200">
                APK &amp; Mobil Paketleme Sekmesi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Geliştirici kodu ile açıldı · Android APK araçları ve bağlantı
                tanılama
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLockApkTab}
            className="min-h-[36px] px-3 rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1 shrink-0"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Kilitle</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-slate-500 dark:text-slate-400">Çalışma Ortamı</p>
            <p className="font-bold mt-0.5">
              {isPackaged ? 'APK / WebView' : 'Web Tarayıcı'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-slate-500 dark:text-slate-400">Yerel Depo</p>
            <p className="font-bold mt-0.5 text-[#4D22B3] dark:text-violet-300">
              {hasLocalStorage ? 'Aktif' : 'Kapalı'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] p-2.5">
            <p className="text-slate-500 dark:text-slate-400">AES-GCM</p>
            <p className="font-bold mt-0.5 text-[#4D22B3] dark:text-violet-300">
              {hasCryptoSubtle ? 'Destekli' : 'Sınırlı'}
            </p>
          </div>
        </div>
      </div>

      {/* ZIP Download Card */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-start gap-2">
          <FileArchive className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              APK &amp; Yayın Paketleri (.zip)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Göreceli (./) dosya yolları, Capacitor v6 Java 17 uyumlu
              yapılandırma ve CORS destekli APK paketi.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={anyExportLoading}
          onClick={() => handleDownloadBundleZip('apk')}
          className="w-full min-h-[44px] rounded-2xl bg-[#4D22B3] hover:bg-[#3F1998] disabled:opacity-60 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          {apkZipLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>APK ZIP Hazırlanıyor...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Sadece APK Dönüştürme Paketi (.zip) İndir</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={anyExportLoading}
          onClick={() => handleDownloadBundleZip('ios')}
          className="w-full min-h-[44px] rounded-2xl bg-[#1F1538] hover:bg-[#2C1E4E] dark:bg-violet-600 dark:hover:bg-violet-500 disabled:opacity-60 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          {iosZipLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>iOS IPA ZIP Hazırlanıyor...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>iOS IPA Paketi (.zip · Yeni Repo) İndir</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={anyExportLoading}
            onClick={() => handleDownloadBundleZip('win')}
            className="min-h-[44px] rounded-2xl bg-sky-700 hover:bg-sky-600 disabled:opacity-60 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 px-2 transition-colors"
          >
            {winZipLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Windows Setup EXE (.zip)</span>
          </button>

          <button
            type="button"
            disabled={anyExportLoading}
            onClick={() => handleDownloadBundleZip('mac')}
            className="min-h-[44px] rounded-2xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 px-2 transition-colors"
          >
            {macZipLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>macOS DMG (.zip)</span>
          </button>
        </div>

        <button
          type="button"
          disabled={anyExportLoading}
          onClick={() => handleDownloadBundleZip('html')}
          className="w-full min-h-[42px] rounded-2xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          {htmlLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Tek HTML Hazırlanıyor...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Online Cache&apos;li HTML Sürümü (.html) İndir</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={anyExportLoading}
          onClick={() => handleDownloadBundleZip('play')}
          className="w-full min-h-[42px] rounded-2xl bg-[#F5F3FA] dark:bg-[#2A1B54] hover:bg-[#EDE8F8] dark:hover:bg-[#352369] disabled:opacity-60 text-[#241152] dark:text-violet-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          {playZipLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Google Play ZIP Hazırlanıyor...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Google Play Yayın Paketi (.zip) İndir</span>
            </>
          )}
        </button>

        {zipMsg && (
          <p className="text-[11px] text-[#4D22B3] dark:text-violet-300 leading-snug">
            {zipMsg}
          </p>
        )}
      </div>

      {/* Remote API Server URL for Installed APK */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-start gap-2">
          <Server className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
              APK Uzak API Sunucu Adresi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              APK içinde yapay zekâ analizinin çalışması için bağlanılacak
              sunucu URL&apos;si (boş bırakılırsa varsayılan sunucu kullanılır).
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveApiBase} className="space-y-2">
          <input
            type="url"
            value={apiBaseInput}
            onChange={(e) => setApiBaseInput(e.target.value)}
            placeholder={DEFAULT_APK_API_BASE}
            className="w-full min-h-[40px] rounded-xl bg-[#F4F2F9] dark:bg-[#2A1B54] border border-[#E6E0F4] dark:border-white/10 px-3 text-xs font-mono"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-[#4D22B3] text-white text-xs font-semibold"
            >
              Adresi Kaydet
            </button>
            <button
              type="button"
              disabled={apiTesting}
              onClick={handleTestHealth}
              className="min-h-[40px] rounded-xl bg-[#F5F3FA] dark:bg-[#2A1B54] text-[#4D22B3] dark:text-violet-200 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${apiTesting ? 'animate-spin' : ''}`}
              />
              <span>Bağlantıyı Test Et</span>
            </button>
          </div>
        </form>

        {apiTestStatus && (
          <div
            className={`rounded-xl p-2.5 text-[11px] flex items-start gap-1.5 ${
              apiTestStatus.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="leading-snug">{apiTestStatus.message}</span>
          </div>
        )}
      </div>

      {/* Troubleshooting & Step-by-Step Guide */}
      <div className="rounded-3xl bg-white dark:bg-[#1E133B] text-[#18122b] dark:text-slate-100 border border-transparent dark:border-white/10 p-4 shadow-lg space-y-2.5">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-[#4D22B3] dark:text-violet-300 shrink-0" />
          <h3 className="text-sm font-bold text-[#241152] dark:text-violet-200">
            Çalışan APK Derleme Rehberi
          </h3>
        </div>
        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            <strong>1. Capacitor Yerel Derleme (Önerilen):</strong> İndirdiğiniz{' '}
            <span className="font-mono">uyanik-apk-paketi.zip</span> dosyasını
            açıp Windows&apos;ta <span className="font-mono">build-apk.bat</span>,
            Mac/Linux&apos;ta <span className="font-mono">./build-apk.sh</span>{' '}
            çalıştırın. Çıktı:{' '}
            <span className="font-mono text-[11px]">
              android/app/build/outputs/apk/debug/app-debug.apk
            </span>
          </p>
          <p>
            <strong>2. Bilgisayarsız Bulut Derleme (GitHub Actions):</strong>{' '}
            ZIP içeriğini bir GitHub deposuna yükleyip Actions sekmesinden{' '}
            <strong>Build Uyanik APK</strong> akışını çalıştırarak hazır{' '}
            <span className="font-mono">.apk</span> dosyasını indirebilirsiniz.
          </p>
          <p>
            <strong>3. Yeni Repo ile iOS IPA Derleme:</strong>{' '}
            <span className="font-mono">uyanik-ios-ipa-paketi.zip</span>{' '}
            içeriğini yeni bir GitHub reposuna yükleyip Actions sekmesinden{' '}
            <strong>Build Uyanik iOS IPA</strong> (macos-latest) iş akışını
            çalıştırarak imzasız <span className="font-mono">.ipa</span>{' '}
            dosyasını indirebilirsiniz (Mac olmadan çalışır).
          </p>
          <p>
            <strong>4. Windows Setup EXE &amp; macOS DMG:</strong>{' '}
            <span className="font-mono">uyanik-windows-exe-paketi.zip</span>{' '}
            ve <span className="font-mono">uyanik-macos-dmg-paketi.zip</span>{' '}
            Electron + NSIS/DMG projeleridir; yerel betikle veya GitHub Actions
            (<span className="font-mono">windows-latest</span> /{' '}
            <span className="font-mono">macos-latest</span>) ile doğrudan
            kurulum dosyası üretir.
          </p>
          <p>
            <strong>5. Online Cache&apos;li HTML:</strong>{' '}
            <span className="font-mono">uyanik-online-cache.html</span>{' '}
            tüm CSS ve JS kodları gömülü tek bir HTML dosyasıdır; tarayıcıda
            Cache API ve <span className="font-mono">localStorage</span> ile
            önbelleğe alınarak çevrimiçi/çevrimdışı hızlı açılır.
          </p>
          <p className="flex items-start gap-1.5 text-[11px] bg-[#F5F3FA] dark:bg-[#2A1B54] rounded-xl p-2.5">
            <Globe className="w-3.5 h-3.5 text-[#4D22B3] dark:text-violet-300 shrink-0 mt-0.5" />
            <span>
              Not: APK içindeki göreceli dosya yolları (<span className="font-mono">./</span>) ve
              otomatik hata yakalayıcı beyaz ekran sorununu önler; AI analizi için
              yukarıdaki uzak sunucu URL&apos;si CORS ile doğrudan bağlanır.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

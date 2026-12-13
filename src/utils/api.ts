const API_BASE_STORAGE_KEY = 'uyanik_api_base_url_v1';

export const DEFAULT_APK_API_BASE =
  'https://ais-pre-uwo23xywjjetjzvxjcgjto-1031937056203.europe-west2.run.app';

export function isPackagedAppContext(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  if (proto === 'file:' || proto === 'capacitor:' || proto === 'ionic:') {
    return true;
  }
  const win = window as unknown as {Capacitor?: unknown};
  if (Boolean(win.Capacitor)) {
    return true;
  }
  // Capacitor Android defaults to https://localhost or http://localhost (without port 3000)
  if (
    window.location.hostname === 'localhost' &&
    window.location.port !== '3000' &&
    window.location.port !== '5173'
  ) {
    return true;
  }
  return false;
}

export function getSavedApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(API_BASE_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setSavedApiBaseUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const cleaned = url.trim().replace(/\/+$/, '');
  try {
    if (!cleaned) {
      window.localStorage.removeItem(API_BASE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(API_BASE_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
}

export function getEffectiveApkApiBase(): string {
  const saved = getSavedApiBaseUrl();
  if (saved) return saved;
  const envBase =
    (
      import.meta as unknown as {env?: Record<string, string | undefined>}
    ).env?.VITE_API_BASE_URL?.trim() || '';
  if (envBase) return envBase.replace(/\/+$/, '');
  return DEFAULT_APK_API_BASE;
}

export function resolveApiUrl(apiPath: string): string {
  const normalizedPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  if (!isPackagedAppContext()) {
    return normalizedPath;
  }
  return `${getEffectiveApkApiBase()}${normalizedPath}`;
}

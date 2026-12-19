export type CookieConsentState = 'accepted' | 'rejected' | null;

const CONSENT_KEY = 'kathi_cookie_consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    plausible?: (eventName: string, options?: { props?: Record<string, string> }) => void;
  }
}

export function getConsent(): CookieConsentState {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    if (value === 'accepted' || value === 'rejected') {
      return value;
    }
    return null;
  } catch {
    return null;
  }
}

export function setConsent(value: 'accepted' | 'rejected'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Ignore storage errors in restricted environments.
  }
  if (value === 'accepted') {
    initAnalyticsIfConfigured();
  }
}

let initialized = false;

function initAnalyticsIfConfigured(): void {
  if (initialized || typeof document === 'undefined') return;
  const gaId = import.meta.env.VITE_GA_ID as string | undefined;
  const plausibleDomain = import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined;

  if (gaId) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
    initialized = true;
  }

  if (plausibleDomain) {
    const script = document.createElement('script');
    script.defer = true;
    script.dataset.domain = plausibleDomain;
    script.src = 'https://plausible.io/js/script.js';
    document.head.appendChild(script);
    initialized = true;
  }
}

export function trackEvent(
  eventName: string,
  props?: Record<string, string>,
): void {
  if (getConsent() !== 'accepted') return;
  initAnalyticsIfConfigured();

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, props ?? {});
  }

  if (typeof window.plausible === 'function') {
    window.plausible(eventName, props ? { props } : undefined);
  }
}

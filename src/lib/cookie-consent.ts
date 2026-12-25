export type CookiePreferences = {
    analytics: boolean;
    marketing: boolean;
};

export type CookieConsentRecord = CookiePreferences & {
    version: number;
    updatedAt: string;
};

const KEY = "pram_cookie_consent";
const VERSION = 1;

export function readConsent(): CookieConsentRecord | null {
    if (typeof window === "undefined") return null;

    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;

        const data = JSON.parse(raw);

        if (
            data.version !== VERSION ||
            typeof data.analytics !== "boolean" ||
            typeof data.marketing !== "boolean"
        ) {
            return null;
        }

        return data;
    } catch {
        return null;
    }
}

export function writeConsent(
    preferences: CookiePreferences
): CookieConsentRecord {
    const consent: CookieConsentRecord = {
        ...preferences,
        version: VERSION,
        updatedAt: new Date().toISOString(),
    };

    try {
        localStorage.setItem(KEY, JSON.stringify(consent));
    } catch {
        // Preferences may not persist if storage is blocked.
    }

    window.dispatchEvent(
        new CustomEvent("pram:consent-changed", {
            detail: consent,
        })
    );

    return consent;
}
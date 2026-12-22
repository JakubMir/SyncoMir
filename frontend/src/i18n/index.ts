import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { cs as dateFnsCs, enUS as dateFnsEnUS, type Locale } from "date-fns/locale";
import en from "./locales/en.json";
import cs from "./locales/cs.json";

export type AppLanguage = "en" | "cs";

const LANGUAGE_STORAGE_KEY = "syncomir-lang";

function detectInitialLanguage(): AppLanguage {
    try {
        const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (stored === "en" || stored === "cs") {
            return stored;
        }
    } catch {
        // Ignore storage errors in private/restricted browsers
    }

    if (typeof navigator !== "undefined") {
        const browserLang = navigator.language?.toLowerCase() ?? "";
        if (browserLang.startsWith("cs") || browserLang.startsWith("sk")) {
            return "cs";
        }
    }
    return "en";
}

function syncDocumentLanguage(lang: string) {
    if (typeof document !== "undefined") {
        document.documentElement.lang = lang === "cs" ? "cs" : "en";
    }
}

const initialLanguage = detectInitialLanguage();
syncDocumentLanguage(initialLanguage);

void i18n.use(initReactI18next).init({
    resources: {
        en: { translation: en },
        cs: { translation: cs },
    },
    lng: initialLanguage,
    fallbackLng: "en",
    interpolation: {
        escapeValue: false, // React already escapes interpolated text
    },
});

i18n.on("languageChanged", (lng) => {
    const normalized: AppLanguage = lng.startsWith("cs") ? "cs" : "en";
    syncDocumentLanguage(normalized);
    try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
        // Ignore storage errors
    }
});

export function getCurrentLanguage(): AppLanguage {
    return i18n.language?.startsWith("cs") ? "cs" : "en";
}

export function getDateFnsLocale(lang?: string): Locale {
    const resolved = lang ?? i18n.language;
    return resolved?.startsWith("cs") ? dateFnsCs : dateFnsEnUS;
}

export default i18n;

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import translationEN from "./assets/locales/en.json";
import translationVI from "./assets/locales/vi.json";
import { ConfigService } from "./assets/lib/kookit-extra-browser.min";

// Vietnamese and English UI supported for Novel Reader
const resources = {
  en: {
    translation: translationEN,
  },
  vi: {
    translation: translationVI,
  },
};

const savedLang = ConfigService.getReaderConfig("lang") || "vi";

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLang === "en" ? "en" : "vi",
    fallbackLng: "vi",
    keySeparator: false,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;

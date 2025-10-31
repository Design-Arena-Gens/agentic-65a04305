"use client";

import { useLanguage } from "@/context/language-context";
import { useMemo } from "react";

const labels = {
  en: {
    en: "English",
    hi: "हिन्दी",
    toggle: "हिन्दी",
  },
  hi: {
    en: "English",
    hi: "हिन्दी",
    toggle: "English",
  },
};

export function LanguageToggle() {
  const { language, toggleLanguage } = useLanguage();

  const label = useMemo(() => labels[language]?.toggle ?? "English", [language]);

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-white px-3 py-1 text-sm font-medium text-primary shadow-subtle transition hover:border-primary hover:text-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      aria-label={
        language === "en"
          ? "Switch interface language to Hindi"
          : "Switch interface language to English"
      }
    >
      <span aria-hidden>{label}</span>
    </button>
  );
}

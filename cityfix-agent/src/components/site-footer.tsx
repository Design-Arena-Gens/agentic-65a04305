"use client";

import Link from "next/link";
import { useLanguage } from "@/context/language-context";

export function SiteFooter() {
  const { language } = useLanguage();
  return (
    <footer className="border-t border-neutral-200 bg-white/90">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm text-neutral-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-base font-semibold text-primary">
            CityFix Agent — {language === "en" ? "Smart Cities Mission" : "स्मार्ट सिटी मिशन"}
          </p>
          <p>
            {language === "en"
              ? "Accelerating Indian municipal services with transparent AI automation."
              : "पारदर्शी एआई स्वचालन के साथ भारतीय नगर सेवाओं को तेज़ करना।"}
          </p>
        </div>
        <div className="flex flex-col gap-2 text-right sm:items-end">
          <Link
            className="text-primary hover:text-primary-dark"
            href="mailto:pilot@cityfix.in"
          >
            pilot@cityfix.in
          </Link>
          <p>
            {language === "en"
              ? "Built for the 30-hour Smart City Innovation Sprint"
              : "30 घंटे के स्मार्ट सिटी नवाचार स्प्रिंट के लिए निर्मित"}
          </p>
        </div>
      </div>
    </footer>
  );
}

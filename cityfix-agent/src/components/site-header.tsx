"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { LanguageToggle } from "./language-toggle";
import { useLanguage } from "@/context/language-context";

const navItems = [
  { href: "/", label: { en: "Home", hi: "मुख्य पृष्ठ" } },
  { href: "/submit", label: { en: "Report", hi: "शिकायत दर्ज" } },
  { href: "/track", label: { en: "Track", hi: "स्थिति देखें" } },
  { href: "/analytics", label: { en: "Impact", hi: "प्रभाव" } },
  { href: "/admin", label: { en: "Admin", hi: "प्रशासन" } },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { language } = useLanguage();

  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-subtle">
            <span className="text-lg font-semibold">CF</span>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">
              CityFix Agent
            </p>
            <p className="text-xs text-neutral-600">
              {language === "en"
                ? "Autonomous civic complaint management"
                : "स्वायत्त नागरिक शिकायत प्रबंधन"}
            </p>
          </div>
        </div>

        <nav className="hidden items-center gap-4 md:flex">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "rounded-full px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  isActive
                    ? "bg-primary text-white shadow-subtle"
                    : "text-neutral-600 hover:text-primary hover:bg-primary/10",
                )}
              >
                {item.label[language]}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          <a
            href="https://wa.me/919999999999"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-full border border-secondary/40 px-4 py-2 text-sm font-semibold text-secondary transition hover:border-secondary hover:bg-secondary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary sm:inline-flex"
          >
            {language === "en" ? "WhatsApp Support" : "व्हाट्सऐप समर्थन"}
          </a>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-primary/10 bg-gradient-to-r from-primary/10 via-secondary/10 to-primary/10 px-4 py-2 text-xs font-medium text-primary md:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              "rounded-full px-3 py-1 transition",
              pathname === item.href
                ? "bg-primary text-white"
                : "bg-white text-primary",
            )}
          >
            {item.label[language]}
          </Link>
        ))}
      </div>
    </header>
  );
}

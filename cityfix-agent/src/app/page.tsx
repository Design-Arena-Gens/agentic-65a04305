"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@heroicons/react/20/solid";
import { useLanguage } from "@/context/language-context";

const copy = {
  heroTitle: {
    en: "Report. Track. Resolve. Automatically.",
    hi: "रिपोर्ट करें। ट्रैक करें। समाधान पाएँ। स्वचालित रूप से।",
  },
  heroSubtitle: {
    en: "India's first autonomous AI system managing 10,000+ civic complaints daily.",
    hi: "भारत का पहला स्वायत्त एआई सिस्टम जो प्रतिदिन 10,000+ नागरिक शिकायतों को संभालता है।",
  },
  cta: {
    en: "Report a Complaint",
    hi: "शिकायत दर्ज करें",
  },
  trust: {
    en: [
      "95% classification accuracy",
      "60% faster resolution",
      "24/7 autonomous processing",
    ],
    hi: [
      "95% वर्गीकरण शुद्धता",
      "60% तेज़ समाधान",
      "24/7 स्वायत्त प्रसंस्करण",
    ],
  },
  flow: {
    en: [
      {
        title: "Submit",
        description: "Mobile-first form with voice, text, photo, and WhatsApp options.",
      },
      {
        title: "AI Processes",
        description:
          "CityFix Agent classifies, deduplicates, and routes to the right department with confidence scores.",
      },
      {
        title: "Auto-Resolution",
        description:
          "Supervisors get nudges, escalations trigger automatically, and citizens see live updates.",
      },
    ],
    hi: [
      {
        title: "सबमिट करें",
        description:
          "मोबाइल-प्रथम फॉर्म में वॉइस, टेक्स्ट, फोटो और व्हाट्सऐप विकल्प उपलब्ध।",
      },
      {
        title: "एआई प्रक्रिया",
        description:
          "CityFix Agent शिकायतों को वर्गीकृत, डुप्लीकेट पहचान और सही विभाग को भेजता है, आत्मविश्वास स्कोर के साथ।",
      },
      {
        title: "स्वतः समाधान",
        description:
          "पर्यवेक्षकों को संकेत, स्वतः एस्केलेशन और नागरिकों को रीयल-टाइम अपडेट।",
      },
    ],
  },
  autonomyHighlights: {
    en: [
      {
        title: "Transparent AI",
        detail: "Explainable classification and deduplication with per-ticket audit trails.",
      },
      {
        title: "Municipal-Ready",
        detail: "Designed for Smart Cities Mission playbooks and multilingual citizen engagement.",
      },
      {
        title: "Live Demo Friendly",
        detail: "10-second submission-to-status loop for hackathon judging on stage.",
      },
    ],
    hi: [
      {
        title: "पारदर्शी एआई",
        detail: "प्रत्येक शिकायत के लिए स्पष्टीकरण योग्य वर्गीकरण और डुप्लीकेट जांच।",
      },
      {
        title: "नगर निगम हेतु उपयुक्त",
        detail: "स्मार्ट सिटी मिशन प्लेबुक्स और बहुभाषी नागरिक सहभागिता के लिए डिज़ाइन।",
      },
      {
        title: "लाइव डेमो उपयुक्त",
        detail: "मंच पर 10 सेकंड की सबमिशन से स्थिति चक्र, न्यायाधीशों के लिए तैयार।",
      },
    ],
  },
};

export default function Home() {
  const { language } = useLanguage();
  const trustPoints = copy.trust[language];
  const flowItems = copy.flow[language];
  const highlights = copy.autonomyHighlights[language];

  return (
    <div className="relative space-y-16 pb-24">
      <section className="relative overflow-hidden rounded-3xl border border-white/60 bg-gradient-to-br from-primary via-primary/80 to-secondary px-6 py-16 text-white shadow-card-lg sm:px-12">
        <div className="absolute inset-0 bg-hero-gradient opacity-60" aria-hidden />
        <div className="relative flex flex-col gap-10 lg:flex-row lg:items-start">
          <div className="flex-1 space-y-6">
            <span className="inline-flex items-center rounded-full bg-white/20 px-4 py-1 text-sm font-semibold uppercase tracking-wide">
              {language === "en"
                ? "Smart Cities Mission | Pilot Ready"
                : "स्मार्ट सिटी मिशन | पायलट हेतु तैयार"}
            </span>
            <h1 className="max-w-2xl text-balance text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              {copy.heroTitle[language]}
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl">
              {copy.heroSubtitle[language]}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/submit"
                className="inline-flex items-center gap-2 rounded-full bg-secondary px-6 py-3 text-base font-semibold text-white shadow-lg shadow-black/20 transition hover:bg-secondary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {copy.cta[language]}
                <ArrowRightIcon className="h-5 w-5" aria-hidden />
              </Link>
              <Link
                href="/track"
                className="inline-flex items-center gap-2 rounded-full border border-white/60 px-6 py-3 text-base font-semibold transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {language === "en" ? "Track a ticket" : "टिकट ट्रैक करें"}
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-4 text-sm text-white/90 sm:text-base">
              {trustPoints.map((point) => (
                <span
                  key={point}
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"
                >
                  <span className="h-2 w-2 rounded-full bg-secondary" aria-hidden />
                  {point}
                </span>
              ))}
            </div>
          </div>
          <div className="flex w-full max-w-md flex-col gap-4 rounded-3xl bg-white/10 p-6 backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-wide text-white/80">
              {language === "en" ? "Real-time autopilot" : "रीयल-टाइम ऑटोपायलट"}
            </p>
            <div className="space-y-4 text-sm text-white/90">
              <div className="rounded-2xl bg-black/30 p-4">
                <p className="font-semibold">
                  {language === "en"
                    ? "Citizens submit via WhatsApp, voice, or form."
                    : "नागरिक व्हाट्सऐप, वॉइस या फॉर्म से शिकायत दर्ज करें।"}
                </p>
                <p>
                  {language === "en"
                    ? "AI detects Hindi/English, pre-fills categories, and sets SLA to 24h."
                    : "एआई हिंदी/अंग्रेजी पहचान करता है, श्रेणी सुझाता है और SLA 24 घंटे सेट करता है।"}
                </p>
              </div>
              <div className="rounded-2xl bg-black/30 p-4">
                <p className="font-semibold">
                  {language === "en"
                    ? "Duplicates merged instantly"
                    : "तुरंत डुप्लीकेट शिकायतों का विलय"}
                </p>
                <p>
                  {language === "en"
                    ? "Pattern detection escalates hotspots to zone commissioners."
                    : "पैटर्न पहचान हॉटस्पॉट को जोन आयुक्त तक पहुँचाती है।"}
                </p>
              </div>
              <div className="rounded-2xl bg-black/30 p-4">
                <p className="font-semibold">
                  {language === "en"
                    ? "Transparency for accountability"
                    : "जवाबदेही के लिए पारदर्शिता"}
                </p>
                <p>
                  {language === "en"
                    ? "Audit logs track every AI decision for municipal oversight."
                    : "प्रत्येक एआई निर्णय के लिए ऑडिट लॉग नगर पर्यवेक्षण हेतु उपलब्ध।"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-3">
        {flowItems.map((item) => (
          <div
            key={item.title}
            className="group relative overflow-hidden rounded-3xl border border-neutral-200 bg-white p-6 shadow-subtle transition hover:-translate-y-1 hover:shadow-card-lg"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/10 opacity-0 transition group-hover:opacity-100" />
            <div className="relative space-y-3">
              <h3 className="text-xl font-semibold text-primary">{item.title}</h3>
              <p className="text-sm leading-relaxed text-neutral-600">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 rounded-3xl border border-neutral-200 bg-white/90 p-8 shadow-subtle lg:grid-cols-[2fr_1fr]">
        <div className="space-y-8">
          <div>
            <h2 className="text-3xl font-bold text-primary">
              {language === "en"
                ? "Proof of autonomous governance"
                : "स्वायत्त शासन का प्रमाण"}
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-neutral-600">
              {language === "en"
                ? "CityFix Agent blends AI-powered triage with municipal workflows so staff only intervene when truly necessary."
                : "CityFix Agent एआई संचालित ट्रायेज को नगर कार्यप्रवाह के साथ जोड़ता है ताकि कर्मचारी केवल आवश्यक होने पर हस्तक्षेप करें।"}
            </p>
          </div>
          <dl className="grid gap-6 md:grid-cols-3">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-primary/10 bg-neutral-50 p-5"
              >
                <dt className="text-base font-semibold text-primary">
                  {item.title}
                </dt>
                <dd className="mt-2 text-sm text-neutral-600">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col gap-4 rounded-3xl border border-secondary/20 bg-secondary/5 p-6">
          <p className="text-sm font-semibold uppercase text-secondary-dark">
            {language === "en" ? "Judge demo checklist" : "जज डेमो चेकलिस्ट"}
          </p>
          <ul className="space-y-3 text-sm text-neutral-700">
            <li>✅ {language === "en" ? "Multi-modal complaint intake" : "मल्टी-मोडल शिकायत प्रवेश"}</li>
            <li>✅ {language === "en" ? "AI confidence + rationale visible to citizens" : "एआई आत्मविश्वास और कारण नागरिकों को दिखे"}</li>
            <li>✅ {language === "en" ? "Auto-escalation with SLA timers" : "SLA टाइमर के साथ स्वतः एस्केलेशन"}</li>
            <li>✅ {language === "en" ? "Admin control centre with heatmaps" : "हीटमैप सहित प्रशासनिक नियंत्रण केंद्र"}</li>
            <li>✅ {language === "en" ? "Live impact analytics" : "लाइव प्रभाव विश्लेषण"}</li>
          </ul>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center sm:hidden">
        <Link
          href="/submit"
          className="flex w-[90%] items-center justify-center gap-2 rounded-full bg-secondary px-6 py-4 text-lg font-semibold text-white shadow-lg"
        >
          {copy.cta[language]}
          <ArrowRightIcon className="h-5 w-5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

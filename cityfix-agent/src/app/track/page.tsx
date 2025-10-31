"use client";

/* eslint-disable @next/next/no-img-element */

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import duration from "dayjs/plugin/duration";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/20/solid";
import { useLanguage } from "@/context/language-context";
import clsx from "clsx";
import Link from "next/link";

dayjs.extend(relativeTime);
dayjs.extend(duration);

type StageStatus =
  | "submitted"
  | "classified"
  | "deduplication"
  | "routed"
  | "in_progress"
  | "resolved";

type Stage = {
  id: StageStatus;
  label: { en: string; hi: string };
  description: { en: string; hi: string };
  timestamp?: string;
  completed: boolean;
};

type DuplicateInsight = {
  count: number;
  neighborhoods: string[];
};

type ResolutionInfo = {
  beforeImage?: string;
  afterImage?: string;
  resolvedBy?: string;
  resolutionNotes?: string;
};

type TrackResponse = {
  ticketId: string;
  category: string;
  department: string;
  confidence: number;
  slaHours: number;
  stages: Stage[];
  duplicateInsight?: DuplicateInsight;
  escalation?: {
    triggered: boolean;
    message: string;
    supervisor: string;
    triggeredAt?: string;
  };
  resolution?: ResolutionInfo;
  createdAt: string;
  lastUpdated: string;
};

const stageDefinitions: Stage[] = [
  {
    id: "submitted",
    label: {
      en: "Submitted",
      hi: "सबमिट हुआ",
    },
    description: {
      en: "Complaint received via form / WhatsApp.",
      hi: "फॉर्म / व्हाट्सऐप से शिकायत प्राप्त।",
    },
    completed: false,
  },
  {
    id: "classified",
    label: {
      en: "Classified",
      hi: "वर्गीकृत",
    },
    description: {
      en: "AI applied category with confidence score.",
      hi: "एआई ने आत्मविश्वास स्कोर के साथ श्रेणी निर्धारित की।",
    },
    completed: false,
  },
  {
    id: "deduplication",
    label: {
      en: "Deduplication Check",
      hi: "डुप्लीकेट जाँच",
    },
    description: {
      en: "Similar complaints merged and prioritised.",
      hi: "समान शिकायतों का विलय और प्राथमिकता की गई।",
    },
    completed: false,
  },
  {
    id: "routed",
    label: {
      en: "Routed",
      hi: "रूट किया गया",
    },
    description: {
      en: "Assigned to ward department automatically.",
      hi: "वार्ड विभाग को स्वतः सौंपा गया।",
    },
    completed: false,
  },
  {
    id: "in_progress",
    label: {
      en: "In Progress",
      hi: "प्रगति में",
    },
    description: {
      en: "Field team working on resolution.",
      hi: "मैदानी टीम समाधान पर कार्यरत।",
    },
    completed: false,
  },
  {
    id: "resolved",
    label: {
      en: "Resolved",
      hi: "सुलझा",
    },
    description: {
      en: "Municipal proof uploaded and citizen notified.",
      hi: "नगर निगम ने प्रमाण अपलोड किया और नागरिक को सूचित किया।",
    },
    completed: false,
  },
];

function buildFallback(ticketId: string): TrackResponse {
  const now = dayjs();
  return {
    ticketId,
    category: "Waste Management",
    department: "Ward Sanitation - Zone II",
    confidence: 93,
    slaHours: 24,
    createdAt: now.subtract(2, "hour").toISOString(),
    lastUpdated: now.subtract(10, "minute").toISOString(),
    stages: stageDefinitions.map((stage, index) => ({
      ...stage,
      completed: index <= 3,
      timestamp: now.subtract((stageDefinitions.length - index) * 30, "minute").toISOString(),
    })),
    duplicateInsight: {
      count: 3,
      neighborhoods: ["Ward 12 - School zone", "Ward 14 - Hospital road"],
    },
    escalation: {
      triggered: false,
      message: "",
      supervisor: "N/A",
    },
    resolution: undefined,
  };
}

function TrackPageContent() {
  const { language } = useLanguage();
  const params = useSearchParams();
  const initialTicket = params.get("ticket") ?? "";
  const [ticketId, setTicketId] = useState(initialTicket);
  const [data, setData] = useState<TrackResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialTicket) {
      void fetchTicket(initialTicket);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTicket]);

  const currentStageIndex = useMemo(() => {
    if (!data) return 0;
    const lastCompleted = data.stages.reduce(
      (latest, stage, index) => (stage.completed ? index : latest),
      -1,
    );
    return Math.max(lastCompleted, 0);
  }, [data]);

  const slaCountdown = useMemo(() => {
    if (!data) return null;
    const created = dayjs(data.createdAt);
    const deadline = created.add(data.slaHours, "hour");
    const remaining = dayjs.duration(deadline.diff(dayjs()));
    return {
      label:
        remaining.asMilliseconds() > 0
          ? `${Math.max(remaining.hours(), 0)}h ${Math.max(remaining.minutes(), 0)}m`
          : language === "en"
            ? "SLA elapsed"
            : "SLA समाप्त",
      isOverdue: remaining.asMilliseconds() <= 0,
    };
  }, [data, language]);

  async function fetchTicket(id: string) {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_FLOWISE_BASE_URL ?? ""}/track/${encodeURIComponent(id)}`,
      );
      if (!response.ok) {
        throw new Error("Not found");
      }
      const payload = (await response.json()) as TrackResponse;
      const normalizedStages = stageDefinitions.map((definition) => {
        const matched = payload.stages.find((stage) => stage.id === definition.id);
        return {
          ...definition,
          ...matched,
          completed: matched?.completed ?? false,
          timestamp: matched?.timestamp ?? definition.timestamp,
        } satisfies Stage;
      });
      setData({ ...payload, stages: normalizedStages });
    } catch (err) {
      console.error(err);
      setData(buildFallback(id));
      setError(
        language === "en"
          ? "Showing live demo data due to connectivity."
          : "कनेक्टिविटी के कारण डेमो डेटा दिखाया जा रहा है।",
      );
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ticketId) return;
    void fetchTicket(ticketId);
  };

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary">
          <MagnifyingGlassIcon className="h-5 w-5" />
          {language === "en"
            ? "Real-time complaint tracking"
            : "रीयल-टाइम शिकायत ट्रैकिंग"}
        </p>
        <h1 className="text-4xl font-bold text-primary">
          {language === "en"
            ? "Track complaint status with complete transparency"
            : "पूरी पारदर्शिता के साथ शिकायत की स्थिति ट्रैक करें"}
        </h1>
        <p className="max-w-3xl text-neutral-600">
          {language === "en"
            ? "CityFix Agent shows how AI classified, deduplicated, routed, and escalated your issue. Enter your ticket ID or scan the QR from your SMS."
            : "CityFix Agent दिखाता है कि एआई ने आपकी शिकायत को कैसे वर्गीकृत, डुप्लीकेट जाँच, रूट और एस्केलेट किया। अपना टिकट आईडी दर्ज करें या एसएमएस से QR स्कैन करें।"}
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-3xl border border-neutral-200 bg-white/90 p-6 shadow-subtle sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-3">
          <input
            type="text"
            value={ticketId}
            onChange={(event) => setTicketId(event.target.value)}
            placeholder={
              language === "en" ? "Enter ticket ID e.g., CF-45219" : "टिकट आईडी दर्ज करें जैसे CF-45219"
            }
            className="flex-1 text-sm text-neutral-700 outline-none"
            aria-label={language === "en" ? "Ticket ID" : "टिकट आईडी"}
            required
          />
          <PaperAirplaneIcon className="h-5 w-5 text-primary" aria-hidden />
        </div>
        <button
          type="submit"
          disabled={!ticketId}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-5 py-3 text-sm font-semibold text-white shadow-subtle transition hover:bg-secondary-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading && <ArrowPathIcon className="h-4 w-4 animate-spin" aria-hidden />}
          {language === "en" ? "Check status" : "स्थिति देखें"}
        </button>
      </form>

      {error && (
        <div className="rounded-3xl border border-warning bg-warning/10 p-4 text-sm text-warning-dark">
          {error}
        </div>
      )}

      {data && (
        <section className="space-y-8">
          <div className="grid gap-4 rounded-3xl border border-neutral-200 bg-white/90 p-6 shadow-subtle sm:grid-cols-4">
            <dl className="space-y-1">
              <dt className="text-xs uppercase text-neutral-500">
                {language === "en" ? "Ticket ID" : "टिकट आईडी"}
              </dt>
              <dd className="text-lg font-semibold text-neutral-800">{data.ticketId}</dd>
            </dl>
            <dl className="space-y-1">
              <dt className="text-xs uppercase text-neutral-500">
                {language === "en" ? "Category" : "श्रेणी"}
              </dt>
              <dd className="text-lg font-semibold text-neutral-800">
                {language === "en" ? data.category : data.category}
              </dd>
            </dl>
            <dl className="space-y-1">
              <dt className="text-xs uppercase text-neutral-500">
                {language === "en" ? "Assigned department" : "सौंपा गया विभाग"}
              </dt>
              <dd className="text-lg font-semibold text-neutral-800">{data.department}</dd>
            </dl>
            <dl className="space-y-1">
              <dt className="text-xs uppercase text-neutral-500">
                {language === "en" ? "AI confidence" : "एआई आत्मविश्वास"}
              </dt>
              <dd className="text-lg font-semibold text-neutral-800">{data.confidence}%</dd>
            </dl>
          </div>

          <div className="rounded-3xl border border-primary/10 bg-white/90 p-6 shadow-subtle">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase text-primary">
                  {language === "en" ? "Live status pipeline" : "लाइव स्थिति पाइपलाइन"}
                </p>
                <p className="text-sm text-neutral-600">
                  {language === "en"
                    ? "Each stage updates automatically every 10 minutes."
                    : "प्रत्येक चरण स्वतः हर 10 मिनट में अपडेट होता है।"}
                </p>
              </div>
              {slaCountdown && (
                <div
                  className={clsx(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold",
                    slaCountdown.isOverdue
                      ? "bg-warning text-white"
                      : "bg-secondary/10 text-secondary-dark",
                  )}
                >
                  <ClockIcon className="h-5 w-5" aria-hidden />
                  {language === "en" ? "Resolution in" : "समाधान में"} {slaCountdown.label}
                </div>
              )}
            </div>

            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              {data.stages.map((stage, index) => {
                const isCurrent = index === currentStageIndex;
                return (
                  <li
                    key={stage.id}
                    className={clsx(
                      "rounded-3xl border p-4 transition",
                      stage.completed
                        ? "border-secondary/40 bg-secondary/10"
                        : "border-neutral-200 bg-neutral-50",
                      isCurrent && "ring-2 ring-primary/30",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-primary">{stage.label[language]}</p>
                      {stage.completed ? (
                        <CheckCircleIcon className="h-5 w-5 text-secondary" aria-hidden />
                      ) : (
                        <ArrowPathIcon className="h-5 w-5 animate-spin text-primary" aria-hidden />
                      )}
                    </div>
                    <p className="mt-2 text-sm text-neutral-600">{stage.description[language]}</p>
                    {stage.timestamp && (
                      <p className="mt-3 text-xs text-neutral-500">
                        {language === "en" ? "Updated" : "अपडेट"}{" "}
                        {dayjs(stage.timestamp).fromNow()}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {data.duplicateInsight && data.duplicateInsight.count > 1 && (
            <div className="flex flex-col gap-3 rounded-3xl border border-warning/30 bg-warning/10 p-6 text-sm text-warning-dark sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ExclamationTriangleIcon className="mt-1 h-5 w-5" aria-hidden />
                <div>
                  <p className="font-semibold">
                    {language === "en"
                      ? `Your complaint is part of a pattern with ${data.duplicateInsight.count} similar reports — escalated to HIGH priority.`
                      : `आपकी शिकायत ${data.duplicateInsight.count} समान रिपोर्ट का हिस्सा है — उच्च प्राथमिकता पर एस्केलेट किया गया।`}
                  </p>
                  <p className="mt-1">
                    {language === "en"
                      ? `Neighbourhoods impacted: ${data.duplicateInsight.neighborhoods.join(", ")}`
                      : `प्रभावित क्षेत्र: ${data.duplicateInsight.neighborhoods.join(", ")}`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {data.escalation && data.escalation.triggered && (
            <div className="rounded-3xl border border-warning/40 bg-white/90 p-6 shadow-subtle">
              <div className="flex items-start gap-3">
                <ExclamationTriangleIcon className="mt-1 h-6 w-6 text-warning-dark" aria-hidden />
                <div className="space-y-2">
                  <p className="text-base font-semibold text-warning-dark">
                    {language === "en"
                      ? "Auto escalation triggered"
                      : "स्वतः एस्केलेशन सक्रिय"}
                  </p>
                  <p className="text-sm text-neutral-700">{data.escalation.message}</p>
                  <p className="text-xs text-neutral-500">
                    {language === "en"
                      ? `Supervisor: ${data.escalation.supervisor}`
                      : `पर्यवेक्षक: ${data.escalation.supervisor}`}
                    {data.escalation.triggeredAt
                      ? ` • ${dayjs(data.escalation.triggeredAt).fromNow()}`
                      : ""}
                  </p>
                </div>
              </div>
            </div>
          )}

          {data.resolution && (
            <div className="grid gap-6 rounded-3xl border border-secondary/30 bg-white/90 p-6 shadow-subtle lg:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-semibold uppercase text-secondary-dark">
                  {language === "en" ? "Resolution update" : "समाधान अपडेट"}
                </p>
                <p className="text-neutral-700">{data.resolution.resolutionNotes}</p>
                <p className="text-xs text-neutral-500">
                  {language === "en"
                    ? `Resolved by ${data.resolution.resolvedBy}`
                    : `${data.resolution.resolvedBy} द्वारा समाधान`}
                  {data.lastUpdated ? ` • ${dayjs(data.lastUpdated).fromNow()}` : ""}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {data.resolution.beforeImage && (
                  <figure className="space-y-1">
                    <img
                      src={data.resolution.beforeImage}
                      alt="Before resolution"
                      className="h-36 w-full rounded-2xl object-cover"
                    />
                    <figcaption className="text-xs text-neutral-500">
                      {language === "en" ? "Before" : "पहले"}
                    </figcaption>
                  </figure>
                )}
                {data.resolution.afterImage && (
                  <figure className="space-y-1">
                    <img
                      src={data.resolution.afterImage}
                      alt="After resolution"
                      className="h-36 w-full rounded-2xl object-cover"
                    />
                    <figcaption className="text-xs text-neutral-500">
                      {language === "en" ? "After" : "बाद में"}
                    </figcaption>
                  </figure>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4 rounded-3xl border border-neutral-200 bg-white/90 p-6 text-sm text-neutral-600 shadow-subtle md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-semibold text-neutral-800">
                {language === "en"
                  ? "Need more help?"
                  : "अधिक सहायता चाहिए?"}
              </p>
              <p>
                {language === "en"
                  ? "Reply to your WhatsApp thread or call 155300 with your ticket ID."
                  : "अपना टिकट आईडी बताकर 155300 पर कॉल करें या व्हाट्सऐप थ्रेड में जवाब दें।"}
              </p>
            </div>
            <Link
              href="/submit"
              className="inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
            >
              {language === "en" ? "Report another issue" : "नई शिकायत दर्ज करें"}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-neutral-200 bg-white/90 p-6 text-sm text-neutral-600 shadow-subtle">
          <ArrowPathIcon className="mr-2 inline h-5 w-5 animate-spin text-primary" aria-hidden />
          Loading ticket tracker…
        </div>
      }
    >
      <TrackPageContent />
    </Suspense>
  );
}

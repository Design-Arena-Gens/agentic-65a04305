"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  ChartBarIcon,
  BoltIcon,
  MapIcon,
} from "@heroicons/react/20/solid";
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
} from "recharts";
import dayjs from "dayjs";
import {
  GoogleMap,
  HeatmapLayer,
  useJsApiLoader,
} from "@react-google-maps/api";
import clsx from "clsx";
import { useLanguage } from "@/context/language-context";

type AnalyticsResponse = {
  totals: {
    processed30d: number;
    duplicateReductionPercent: number;
    avgResolutionHours: number;
    satisfactionPercent: number;
  };
  resolutionByCategory: Array<{ category: string; hours: number }>;
  heatmap: Array<{ lat: number; lng: number; intensity: number }>;
  liveFeed: Array<{
    ticketId: string;
    category: string;
    resolvedAt: string;
    beforeImage?: string;
    afterImage?: string;
  }>;
};

const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const fallbackMapsKey = "CITYFIX_PLACEHOLDER_KEY";

const mapStyles: google.maps.MapTypeStyle[] = [
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#cfe7ff" }],
  },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#ffffff" }],
  },
];

function buildFallbackAnalytics(): AnalyticsResponse {
  const now = dayjs();
  return {
    totals: {
      processed30d: 3247,
      duplicateReductionPercent: 40,
      avgResolutionHours: 18.5,
      satisfactionPercent: 89,
    },
    resolutionByCategory: [
      { category: "Waste", hours: 16 },
      { category: "Roads", hours: 22 },
      { category: "Water", hours: 19 },
      { category: "Lighting", hours: 24 },
    ],
    heatmap: [
      { lat: 28.6139, lng: 77.209, intensity: 1 },
      { lat: 28.635, lng: 77.225, intensity: 0.8 },
      { lat: 28.61, lng: 77.195, intensity: 0.6 },
      { lat: 28.57, lng: 77.2, intensity: 0.4 },
    ],
    liveFeed: new Array(10).fill(null).map((_, index) => ({
      ticketId: `CF-45${210 + index}`,
      category: index % 2 === 0 ? "Waste" : "Roads",
      resolvedAt: now.subtract(index * 42, "minute").toISOString(),
      beforeImage:
        "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=60",
      afterImage:
        "https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=600&q=60",
    })),
  };
}

export default function AnalyticsPage() {
  const { language } = useLanguage();
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { isLoaded } = useJsApiLoader({
    id: "cityfix-maps",
    googleMapsApiKey: googleMapsKey ?? fallbackMapsKey,
    libraries: ["visualization"],
  });
  const isMapReady = Boolean(googleMapsKey) && isLoaded;

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_FLOWISE_BASE_URL ?? ""}/analytics`,
        );
        if (!response.ok) {
          throw new Error("Failed to fetch analytics");
        }
        const payload = (await response.json()) as AnalyticsResponse;
        setAnalytics(payload);
      } catch (err) {
        console.error(err);
        setAnalytics(buildFallbackAnalytics());
        setError(
          language === "en"
            ? "Showing demo insights. Connect to Flowise to see live KPIs."
            : "डेमो इनसाइट्स प्रदर्शित। लाइव KPI देखने हेतु Flowise से कनेक्ट करें।",
        );
      }
    }
    void fetchAnalytics();
  }, [language]);

  const totals = analytics?.totals;

  const barChartData = useMemo(
    () => analytics?.resolutionByCategory ?? [],
    [analytics],
  );

  return (
    <div className="space-y-10">
      <header className="space-y-4">
        <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary">
          <ChartBarIcon className="h-5 w-5" aria-hidden />
          {language === "en" ? "Impact intelligence" : "प्रभाव इंटेलिजेंस"}
        </p>
        <h1 className="text-4xl font-bold text-primary">
          {language === "en"
            ? "Proof that autonomous AI delivers cleaner, faster cities"
            : "साबित करें कि स्वायत्त एआई शहरों को तेज़ और स्वच्छ बनाता है"}
        </h1>
        <p className="max-w-3xl text-neutral-600">
          {language === "en"
            ? "These benchmarks help Smart Cities Mission leaders evaluate the ROI of CityFix Agent deployments across municipal services."
            : "ये मानक स्मार्ट सिटी मिशन नेताओं को नगर सेवाओं में CityFix Agent तैनाती के ROI का आकलन करने में मदद करते हैं।"}
        </p>
        {error && (
          <p className="rounded-2xl border border-warning bg-warning/10 px-4 py-2 text-sm text-warning-dark">
            {error}
          </p>
        )}
      </header>

      {totals && (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title={
              language === "en"
                ? "Complaints processed (30d)"
                : "प्रक्रिया हुई शिकायतें (30 दिन)"
            }
            value={totals.processed30d.toLocaleString("en-IN")}
            subtitle={
              language === "en"
                ? "Fully autonomous ingestion, classification, routing."
                : "पूर्ण स्वायत्त प्रविष्टि, वर्गीकरण, रूटिंग।"
            }
          />
          <StatCard
            highlight
            title={
              language === "en"
                ? "Duplicate reduction"
                : "डुप्लीकेट में कमी"
            }
            value={`${totals.duplicateReductionPercent}%`}
            subtitle={
              language === "en"
                ? "Equivalent to ₹37L saved in ward manpower."
                : "वार्ड मानव संसाधन में ₹37 लाख की बचत।"
            }
          />
          <StatCard
            title={
              language === "en"
                ? "Average resolution"
                : "औसत समाधान"
            }
            value={`${totals.avgResolutionHours}h`}
            subtitle={
              language === "en"
                ? "Vs 72h baseline across comparable Indian cities."
                : "भारतीय शहरों के 72 घंटे औसत की तुलना में।"
            }
          />
          <StatCard
            title={
              language === "en"
                ? "Citizen satisfaction"
                : "नागरिक संतुष्टि"
            }
            value={`${totals.satisfactionPercent}%`}
            subtitle={
              language === "en"
                ? "Based on multilingual IVR and WhatsApp feedback."
                : "बहुभाषी IVR और व्हाट्सऐप प्रतिक्रियाओं पर आधारित।"
            }
          />
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-[1.3fr,1fr]">
        <div className="rounded-3xl border border-neutral-200 bg-white/90 p-6 shadow-subtle">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-primary">
                {language === "en"
                  ? "Resolution time by service"
                  : "सेवा अनुसार समाधान समय"}
              </p>
              <p className="text-sm text-neutral-600">
                {language === "en"
                  ? "AI prioritises based on population most at risk."
                  : "एआई जोखिमग्रस्त जनसंख्या के आधार पर प्राथमिकता देता है।"}
              </p>
            </div>
            <BoltIcon className="h-6 w-6 text-secondary" aria-hidden />
          </div>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" stroke="#475569" />
                <YAxis stroke="#475569" />
                <Tooltip
                  cursor={{ fill: "rgba(59,130,246,0.1)" }}
                  contentStyle={{ borderRadius: 12 }}
                />
                <Bar
                  dataKey="hours"
                  fill="#3B82F6"
                  radius={[12, 12, 0, 0]}
                  label={{ position: "top", fill: "#1E293B" }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-neutral-200 bg-white/90 p-6 shadow-subtle">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <MapIcon className="h-5 w-5" aria-hidden />
            {language === "en"
              ? "Complaint density heatmap"
              : "शिकायत घनत्व हीटमैप"}
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            {language === "en"
              ? "Identify hotspots for pre-emptive sanitation rounds."
              : "पूर्व सक्रिय स्वच्छता दौरों के लिए हॉटस्पॉट पहचानें।"}
          </p>
          {isMapReady ? (
            <div className="mt-4 h-72 overflow-hidden rounded-2xl">
              <GoogleMap
                mapContainerStyle={{ width: "100%", height: "100%" }}
                center={{ lat: 28.6139, lng: 77.209 }}
                zoom={12}
                options={{ styles: mapStyles, disableDefaultUI: true }}
              >
                {analytics && (
                  <HeatmapLayer
                    data={analytics.heatmap.map(
                      (point) =>
                        ({
                          location: new google.maps.LatLng(point.lat, point.lng),
                          weight: point.intensity,
                        }),
                    )}
                    options={{ radius: 35 }}
                  />
                )}
              </GoogleMap>
            </div>
          ) : (
            <div className="mt-4 flex h-72 items-center justify-center rounded-2xl bg-neutral-100 px-4 text-center text-xs text-neutral-500">
              {language === "en"
                ? "Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to visualize density."
                : "घनत्व देखने हेतु NEXT_PUBLIC_GOOGLE_MAPS_API_KEY जोड़ें।"}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white/90 p-6 shadow-subtle">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-primary">
              {language === "en"
                ? "Last 10 resolved complaints"
                : "अंतिम 10 सुलझी शिकायतें"}
            </p>
            <p className="text-sm text-neutral-600">
              {language === "en"
                ? "Updated in real-time for demo walk-throughs."
                : "डेमो वॉक-थ्रू के लिए रीयल-टाइम अपडेट।"}
            </p>
          </div>
          <Link
            href="/track"
            className="inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary/10"
          >
            {language === "en" ? "View pipeline" : "पाइपलाइन देखें"}
            <ArrowUpRightIcon className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="relative h-48 overflow-hidden">
          <div className="animate-scroll space-y-4">
            {analytics?.liveFeed.map((item) => (
              <article
                key={item.ticketId}
                className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700"
              >
                <div className="w-32 overflow-hidden rounded-xl">
                  <img
                    src={item.afterImage ?? "/demo/waste-after.jpg"}
                    alt="Resolved proof"
                    className="h-20 w-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-primary">{item.ticketId}</p>
                  <p>
                    {language === "en" ? "Category" : "श्रेणी"}: {item.category}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {language === "en" ? "Resolved" : "सुलझा"}{" "}
                    {dayjs(item.resolvedAt).fromNow()}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  highlight,
}: {
  title: string;
  value: string;
  subtitle: string;
  highlight?: boolean;
}) {
  return (
    <article
      className={clsx(
        "rounded-3xl border p-6 shadow-subtle transition hover:-translate-y-1",
        highlight
          ? "border-secondary/40 bg-secondary/5 text-secondary-dark"
          : "border-neutral-200 bg-white text-neutral-800",
      )}
    >
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-3 text-3xl font-bold">{value}</p>
      <p className="mt-2 text-xs text-neutral-500">{subtitle}</p>
    </article>
  );
}

"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  ArrowPathIcon,
  EyeIcon,
  FunnelIcon,
  LockClosedIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@heroicons/react/20/solid";
import clsx from "clsx";
import {
  GoogleMap,
  HeatmapLayer,
  useJsApiLoader,
} from "@react-google-maps/api";
import { useLanguage } from "@/context/language-context";

dayjs.extend(relativeTime);

type Priority = "high" | "medium" | "low";
type Status = "new" | "in_progress" | "resolved";

type AdminComplaint = {
  id: string;
  category: string;
  priority: Priority;
  status: Status;
  location: string;
  lat: number;
  lng: number;
  createdAt: string;
  slaStatus: "on_track" | "due_soon" | "overdue";
  department: string;
  citizenName: string;
  citizenChannel: "web" | "whatsapp" | "voice";
  aiReasoning: string;
  duplicateClusterIds?: string[];
  attachments?: string[];
  resolutionPhotos?: string[];
};

type AdminDashboardResponse = {
  metrics: {
    openComplaints: number;
    urgentSchoolHospital: number;
    avgResolutionHours: number;
    duplicateReductionPercent: number;
  };
  complaints: AdminComplaint[];
};

const adminPasscode =
  process.env.NEXT_PUBLIC_ADMIN_PASSCODE ?? "cityfix@demo";
const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const fallbackMapsKey = "CITYFIX_PLACEHOLDER_KEY";

const mapStyles: google.maps.MapTypeStyle[] = [
  {
    featureType: "water",
    elementType: "geometry.fill",
    stylers: [{ color: "#c3e0f9" }],
  },
  {
    featureType: "poi",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#f2f2f2" }],
  },
];

function buildFallbackResponse(): AdminDashboardResponse {
  const base = dayjs();
  const complaints: AdminComplaint[] = [
    {
      id: "CF-45219",
      category: "Waste Management",
      priority: "high",
      status: "in_progress",
      location: "Ward 12 • Sarvodaya School",
      lat: 28.6139,
      lng: 77.209,
      createdAt: base.subtract(2, "hour").toISOString(),
      slaStatus: "due_soon",
      department: "Sanitation - Zone II",
      citizenName: "Ritu Sharma",
      citizenChannel: "whatsapp",
      aiReasoning:
        "Detected: Garbage overflow with school proximity → escalated to high priority due to children safety zone",
      duplicateClusterIds: ["CL-102", "CL-87"],
      attachments: [
        "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=60",
      ],
    },
    {
      id: "CF-45220",
      category: "Roads & Potholes",
      priority: "medium",
      status: "new",
      location: "Ward 8 • Metro Station Road",
      lat: 28.6448,
      lng: 77.2167,
      createdAt: base.subtract(30, "minute").toISOString(),
      slaStatus: "on_track",
      department: "Roads - Central Division",
      citizenName: "Arun Gupta",
      citizenChannel: "web",
      aiReasoning:
        "Text mentions 'pothole' and 'metro station' → mapped to Roads & Potholes, moderate priority.",
      attachments: [
        "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=60",
      ],
    },
    {
      id: "CF-45180",
      category: "Water Supply",
      priority: "high",
      status: "resolved",
      location: "Ward 5 • Indira Camp",
      lat: 28.63,
      lng: 77.28,
      createdAt: base.subtract(28, "hour").toISOString(),
      slaStatus: "on_track",
      department: "Water Works - East",
      citizenName: "Neha Verma",
      citizenChannel: "voice",
      aiReasoning:
        "Voice transcript: 'pipeline burst, water leakage school' → Water Supply with school zone flag.",
      resolutionPhotos: [
        "https://images.unsplash.com/photo-1505238680356-667803448bb6?auto=format&fit=crop&w=600&q=60",
        "https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=600&q=60",
      ],
    },
  ];

  return {
    metrics: {
      openComplaints: complaints.filter(
        (complaint) => complaint.status !== "resolved",
      ).length,
      urgentSchoolHospital: complaints.filter(
        (complaint) =>
          complaint.priority === "high" &&
          complaint.location.toLowerCase().includes("school"),
      ).length,
      avgResolutionHours: 18.5,
      duplicateReductionPercent: 40,
    },
    complaints,
  };
}

export default function AdminDashboardPage() {
  const { language } = useLanguage();
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<Priority | "all">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { isLoaded } = useJsApiLoader({
    id: "cityfix-maps",
    googleMapsApiKey: googleMapsKey ?? fallbackMapsKey,
    libraries: ["visualization"],
  });
  const isMapReady = Boolean(googleMapsKey) && isLoaded;

  useEffect(() => {
    if (!isAuthenticated) return;
    async function fetchDashboard() {
      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_FLOWISE_BASE_URL ?? ""}/admin/complaints`,
        );
        if (!response.ok) {
          throw new Error("Failed to fetch");
        }
        const payload = (await response.json()) as AdminDashboardResponse;
        setDashboard(payload);
      } catch (err) {
        console.error(err);
        setDashboard(buildFallbackResponse());
        setError(
          language === "en"
            ? "Demo data loaded. Connect API for production."
            : "डेमो डेटा लोड किया गया। प्रोडक्शन के लिए API कनेक्ट करें।",
        );
      } finally {
        setIsLoading(false);
      }
    }
    void fetchDashboard();
  }, [isAuthenticated, language]);

  const filteredComplaints = useMemo(() => {
    if (!dashboard) return [];
    return dashboard.complaints.filter((complaint) => {
      const matchesSearch =
        complaint.id.toLowerCase().includes(search.toLowerCase()) ||
        complaint.location.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        filterCategory === "all" ||
        complaint.category.toLowerCase() === filterCategory.toLowerCase();
      const matchesPriority =
        filterPriority === "all" || complaint.priority === filterPriority;
      return matchesSearch && matchesCategory && matchesPriority;
    });
  }, [dashboard, filterCategory, filterPriority, search]);

  const handleBulkAction = (status: Status) => {
    if (!dashboard) return;
    const updated = {
      ...dashboard,
      complaints: dashboard.complaints.map((complaint) =>
        selectedIds.includes(complaint.id)
          ? { ...complaint, status }
          : complaint,
      ),
    };
    setDashboard(updated);
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl space-y-6 rounded-3xl border border-neutral-200 bg-white/90 p-8 text-center shadow-subtle">
        <LockClosedIcon className="mx-auto h-10 w-10 text-primary" aria-hidden />
        <h1 className="text-3xl font-bold text-primary">
          {language === "en"
            ? "Municipal command centre"
            : "नगर निगम कमांड सेंटर"}
        </h1>
        <p className="text-sm text-neutral-600">
          {language === "en"
            ? "Enter the staff passcode provided during onboarding."
            : "ऑनबोर्डिंग के दौरान दिया गया स्टाफ पासकोड दर्ज करें।"}
        </p>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (password === adminPasscode) {
              setIsAuthenticated(true);
            } else {
              setError(
                language === "en"
                  ? "Incorrect passcode. Please try again."
                  : "गलत पासकोड। कृपया पुनः प्रयास करें।",
              );
            }
          }}
        >
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-full border border-neutral-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
            placeholder={language === "en" ? "Enter passcode" : "पासकोड दर्ज करें"}
            aria-label={language === "en" ? "Admin passcode" : "एडमिन पासकोड"}
          />
          <button
            type="submit"
            className="w-full rounded-full bg-secondary px-5 py-3 text-sm font-semibold text-white shadow-subtle transition hover:bg-secondary-dark"
          >
            {language === "en" ? "Enter dashboard" : "डैशबोर्ड खोलें"}
          </button>
        </form>
        {error && <p className="text-sm text-warning-dark">{error}</p>}
      </div>
    );
  }

  const metrics = dashboard?.metrics;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase text-primary">
            {language === "en"
              ? "Autonomous command centre"
              : "स्वायत्त कमांड सेंटर"}
          </p>
          <h1 className="text-4xl font-bold text-primary">
            {language === "en"
              ? "Live complaint control room"
              : "लाइव शिकायत नियंत्रण कक्ष"}
          </h1>
          {error && (
            <p className="mt-2 text-sm text-warning-dark">
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-neutral-500">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
            {language === "en" ? "AI autopilot ON" : "एआई ऑटोपायलट चालू"}
          </span>
          <span className="rounded-full bg-secondary/10 px-3 py-1 text-secondary-dark">
            {language === "en" ? "SLA: 24h citywide" : "SLA: 24 घंटे"}
          </span>
          <span className="rounded-full bg-neutral-200 px-3 py-1 text-neutral-700">
            {language === "en"
              ? dayjs().format("DD MMM YYYY, HH:mm")
              : dayjs().format("DD MMM YYYY, HH:mm")}
          </span>
        </div>
      </header>

      {isLoading && (
        <div className="flex items-center gap-2 rounded-3xl border border-neutral-200 bg-white/90 p-4 text-sm text-neutral-600 shadow-subtle">
          <ArrowPathIcon className="h-5 w-5 animate-spin text-primary" aria-hidden />
          {language === "en"
            ? "Syncing latest complaints from Flowise agent..."
            : "Flowise एजेंट से नवीनतम शिकायतें सिंक हो रही हैं..."}
        </div>
      )}

      {metrics && (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-3xl border border-primary/20 bg-white p-6 shadow-subtle">
            <p className="text-sm font-semibold text-primary">
              {language === "en" ? "Open complaints" : "खुली शिकायतें"}
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-900">
              {metrics.openComplaints}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {language === "en"
                ? `${metrics.urgentSchoolHospital} urgent in school / hospital zones`
                : `स्कूल/अस्पताल क्षेत्रों में ${metrics.urgentSchoolHospital} अति-आवश्यक`}
            </p>
          </article>
          <article className="rounded-3xl border border-secondary/30 bg-secondary/5 p-6 shadow-subtle">
            <p className="text-sm font-semibold text-secondary-dark">
              {language === "en" ? "Avg resolution time" : "औसत समाधान समय"}
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-900">
              {metrics.avgResolutionHours}h
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {language === "en"
                ? "60% faster than city baseline (72h)"
                : "शहर औसत (72h) से 60% तेज़"}
            </p>
          </article>
          <article className="rounded-3xl border border-warning/20 bg-white p-6 shadow-subtle">
            <p className="text-sm font-semibold text-warning-dark">
              {language === "en" ? "Duplicate reduction" : "डुप्लीकेट में कमी"}
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-900">
              {metrics.duplicateReductionPercent}%
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {language === "en"
                ? "Savings in citizen follow-ups"
                : "नागरिक फॉलो-अप में बचत"}
            </p>
          </article>
          <article className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-subtle">
            <p className="text-sm font-semibold text-neutral-800">
              {language === "en" ? "AI autopilot health" : "एआई ऑटोपायलट स्वास्थ्य"}
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-900">99.1%</p>
            <p className="mt-1 text-xs text-neutral-500">
              {language === "en"
                ? "Routing uptime in last 7 days"
                : "पिछले 7 दिनों में रूटिंग अपटाइम"}
            </p>
          </article>
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-[1.4fr,1fr]">
        <div className="space-y-4 rounded-3xl border border-neutral-200 bg-white/90 p-5 shadow-subtle">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <FunnelIcon className="h-5 w-5" aria-hidden />
              {language === "en"
                ? "Filter queue"
                : "क्यू फिल्टर करें"}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="rounded-full border border-neutral-200 px-4 py-2 text-xs shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder={language === "en" ? "Search ticket / ward" : "टिकट/वार्ड खोजें"}
              />
              <select
                className="rounded-full border border-neutral-200 px-4 py-2 text-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={filterCategory}
                onChange={(event) => setFilterCategory(event.target.value)}
              >
                <option value="all">
                  {language === "en" ? "All categories" : "सभी श्रेणियाँ"}
                </option>
                <option value="waste">
                  {language === "en" ? "Waste" : "कचरा"}
                </option>
                <option value="roads">
                  {language === "en" ? "Roads" : "सड़क"}
                </option>
                <option value="water">
                  {language === "en" ? "Water" : "जल"}
                </option>
              </select>
              <select
                className="rounded-full border border-neutral-200 px-4 py-2 text-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={filterPriority}
                onChange={(event) =>
                  setFilterPriority(event.target.value as Priority | "all")
                }
              >
                <option value="all">
                  {language === "en" ? "All priorities" : "सभी प्राथमिकताएँ"}
                </option>
                <option value="high">
                  {language === "en" ? "High" : "उच्च"}
                </option>
                <option value="medium">
                  {language === "en" ? "Medium" : "मध्यम"}
                </option>
                <option value="low">
                  {language === "en" ? "Low" : "निम्न"}
                </option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => handleBulkAction("in_progress")}
              className="rounded-full border border-primary px-3 py-1 font-semibold text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {language === "en"
                ? "Mark as in progress"
                : "प्रगति में चिह्नित करें"}
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => handleBulkAction("resolved")}
              className="rounded-full border border-secondary/40 px-3 py-1 font-semibold text-secondary-dark transition hover:bg-secondary/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {language === "en"
                ? "Upload resolution photos"
                : "समाधान फोटो अपलोड करें"}
            </button>
            <span>
              {selectedIds.length}{" "}
              {language === "en" ? "selected" : "चयनित"}
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200">
            <table className="min-w-full divide-y divide-neutral-200 text-sm">
              <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      aria-label={language === "en" ? "Select all" : "सभी चुनें"}
                      checked={
                        filteredComplaints.length > 0 &&
                        selectedIds.length === filteredComplaints.length
                      }
                      onChange={(event) => {
                        if (event.target.checked) {
                          setSelectedIds(filteredComplaints.map((item) => item.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                    />
                  </th>
                  <th className="px-4 py-3 text-left">Ticket</th>
                  <th className="px-4 py-3 text-left">
                    {language === "en" ? "Category" : "श्रेणी"}
                  </th>
                  <th className="px-4 py-3 text-left">
                    {language === "en" ? "Priority" : "प्राथमिकता"}
                  </th>
                  <th className="px-4 py-3 text-left">
                    {language === "en" ? "Location" : "स्थान"}
                  </th>
                  <th className="px-4 py-3 text-left">
                    {language === "en" ? "SLA status" : "SLA स्थिति"}
                  </th>
                  <th className="px-4 py-3 text-left">
                    {language === "en" ? "Actions" : "कार्रवाई"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 bg-white">
                {filteredComplaints.map((complaint) => (
                  <tr key={complaint.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ticket ${complaint.id}`}
                        checked={selectedIds.includes(complaint.id)}
                        onChange={(event) => {
                          setSelectedIds((prev) =>
                            event.target.checked
                              ? [...prev, complaint.id]
                              : prev.filter((id) => id !== complaint.id),
                          );
                        }}
                      />
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary">
                      {complaint.id}
                    </td>
                    <td className="px-4 py-3 text-neutral-700">
                      {complaint.category}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          "rounded-full px-3 py-1 text-xs font-semibold capitalize",
                          complaint.priority === "high" && "bg-warning/10 text-warning-dark",
                          complaint.priority === "medium" &&
                            "bg-secondary/10 text-secondary-dark",
                          complaint.priority === "low" && "bg-primary/10 text-primary",
                        )}
                      >
                        {language === "en"
                          ? complaint.priority
                          : complaint.priority === "high"
                            ? "उच्च"
                            : complaint.priority === "medium"
                              ? "मध्यम"
                              : "निम्न"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-neutral-700">
                      {complaint.location}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          "rounded-full px-3 py-1 text-xs font-semibold",
                          complaint.slaStatus === "on_track" &&
                            "bg-secondary/10 text-secondary-dark",
                          complaint.slaStatus === "due_soon" &&
                            "bg-warning/10 text-warning-dark",
                          complaint.slaStatus === "overdue" &&
                            "bg-warning text-white",
                        )}
                      >
                        {complaint.slaStatus === "on_track"
                          ? language === "en"
                            ? "On track"
                            : "समय पर"
                          : complaint.slaStatus === "due_soon"
                            ? language === "en"
                              ? "Due soon"
                              : "जल्द देय"
                            : language === "en"
                              ? "Overdue"
                              : "अतिदेय"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-full border border-primary px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary/10"
                        onClick={() => setDetailId(complaint.id)}
                      >
                        <EyeIcon className="h-4 w-4" aria-hidden />
                        {language === "en" ? "View" : "देखें"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-neutral-200 bg-white/90 p-5 shadow-subtle">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <MapPinIcon className="h-5 w-5" aria-hidden />
            {language === "en"
              ? "Heatmap of complaint clusters"
              : "शिकायत क्लस्टर का हीटमैप"}
          </div>
          {isMapReady ? (
            <div className="h-[320px] overflow-hidden rounded-2xl">
              <GoogleMap
                mapContainerStyle={{ width: "100%", height: "100%" }}
                center={{ lat: 28.6139, lng: 77.209 }}
                zoom={12}
                options={{ styles: mapStyles, disableDefaultUI: true }}
              >
                {dashboard && dashboard.complaints.length > 0 && (
                  <HeatmapLayer
                    data={dashboard.complaints.map(
                      (complaint) =>
                        new google.maps.LatLng(complaint.lat, complaint.lng),
                    )}
                    options={{ radius: 30, dissipating: true }}
                  />
                )}
              </GoogleMap>
            </div>
          ) : (
            <div className="flex h-[320px] items-center justify-center rounded-2xl bg-neutral-100 px-4 text-center text-xs text-neutral-500">
              {language === "en"
                ? "Configure NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to view heatmap."
                : "हीटमैप देखने हेतु NEXT_PUBLIC_GOOGLE_MAPS_API_KEY कॉन्फ़िगर करें।"}
            </div>
          )}
          <div className="rounded-2xl border border-primary/10 bg-primary/5 p-4 text-sm text-neutral-700">
            <p className="font-semibold text-primary">
              {language === "en"
                ? "Autonomous escalations"
                : "स्वायत्त एस्केलेशन"}
            </p>
            <p>
              {language === "en"
                ? "CityFix Agent merges duplicate clusters and alerts zonal commissioners automatically."
                : "CityFix Agent डुप्लीकेट क्लस्टर को जोड़कर जोनल कमिश्नरों को स्वतः सूचित करता है।"}
            </p>
          </div>
        </div>
      </section>

      {detailId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-10">
          <div className="relative w-full max-w-3xl space-y-4 rounded-3xl border border-neutral-200 bg-white p-6 shadow-card-lg">
            <button
              type="button"
              className="absolute right-4 top-4 text-sm text-neutral-500"
              onClick={() => setDetailId(null)}
            >
              ✕
            </button>
            {dashboard ? (
              (() => {
                const complaint = dashboard.complaints.find(
                  (item) => item.id === detailId,
                );
                if (!complaint) return null;
                return (
                  <div className="space-y-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-primary">
                          {complaint.category}
                        </p>
                        <h2 className="text-2xl font-bold text-neutral-900">
                          {complaint.id}
                        </h2>
                        <p className="text-xs text-neutral-500">
                          {language === "en"
                            ? `Received ${dayjs(complaint.createdAt).fromNow()} via ${
                                complaint.citizenChannel
                              }`
                            : `${dayjs(complaint.createdAt).fromNow()} पूर्व प्राप्त • ${
                                complaint.citizenChannel === "web"
                                  ? "वेब"
                                  : complaint.citizenChannel === "whatsapp"
                                    ? "व्हाट्सऐप"
                                    : "वॉइस"
                              }`}
                        </p>
                      </div>
                      <span
                        className={clsx(
                          "rounded-full px-4 py-2 text-xs font-semibold",
                          complaint.status === "resolved" &&
                            "bg-secondary/10 text-secondary-dark",
                          complaint.status === "in_progress" &&
                            "bg-primary/10 text-primary",
                          complaint.status === "new" &&
                            "bg-warning/10 text-warning-dark",
                        )}
                      >
                        {language === "en"
                          ? complaint.status.replace("_", " ")
                          : complaint.status === "resolved"
                            ? "सुलझा"
                            : complaint.status === "in_progress"
                              ? "प्रगति में"
                              : "नई"}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700">
                      <p className="font-semibold text-neutral-900">
                        {language === "en"
                          ? "AI classification reasoning"
                          : "एआई वर्गीकरण तर्क"}
                      </p>
                      <p>{complaint.aiReasoning}</p>
                      {complaint.duplicateClusterIds && (
                        <p className="mt-2 text-xs text-neutral-500">
                          {language === "en"
                            ? `Similar cluster IDs: ${complaint.duplicateClusterIds.join(", ")}`
                            : `समान क्लस्टर आईडी: ${complaint.duplicateClusterIds.join(", ")}`}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
                        <p className="font-semibold text-neutral-900">
                          {language === "en" ? "Assigned department" : "सौंपा गया विभाग"}
                        </p>
                        <p>{complaint.department}</p>
                      </div>
                      <div className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
                        <p className="font-semibold text-neutral-900">
                          {language === "en" ? "Citizen contact" : "नागरिक संपर्क"}
                        </p>
                        <p>{complaint.citizenName}</p>
                      </div>
                    </div>

                    {complaint.attachments && complaint.attachments.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold text-neutral-900">
                          {language === "en" ? "Submitted media" : "जमा मीडिया"}
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-3">
                          {complaint.attachments.map((attachment) => (
                            <img
                              key={attachment}
                              src={attachment}
                              alt="Attachment"
                              className="h-32 w-full rounded-2xl object-cover"
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {complaint.resolutionPhotos &&
                      complaint.resolutionPhotos.length > 0 && (
                        <div>
                          <p className="text-sm font-semibold text-neutral-900">
                            {language === "en"
                              ? "Resolution proofs"
                              : "समाधान प्रमाण"}
                          </p>
                          <div className="mt-2 grid grid-cols-2 gap-3">
                            {complaint.resolutionPhotos.map((photo) => (
                              <img
                                key={photo}
                                src={photo}
                                alt="Resolution proof"
                                className="h-32 w-full rounded-2xl object-cover"
                              />
                            ))}
                          </div>
                        </div>
                      )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-white shadow-subtle transition hover:bg-secondary-dark"
                      >
                        <ShieldCheckIcon className="h-4 w-4" aria-hidden />
                        {language === "en"
                          ? "Mark as resolved"
                          : "सुलझा चिह्नित करें"}
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
                      >
                        {language === "en"
                          ? "Request more evidence"
                          : "अधिक प्रमाण मांगे"}
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

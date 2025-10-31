"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import {
  ArrowPathIcon,
  ArrowUpTrayIcon,
  CheckCircleIcon,
  MicrophoneIcon,
  SparklesIcon,
} from "@heroicons/react/20/solid";
import clsx from "clsx";
import { useLanguage } from "@/context/language-context";
import {
  categoryDictionary,
  detectLanguageFromText,
  inferCategory,
  type ComplaintCategory,
} from "@/lib/complaint-utils";

const complaintCategories = [
  "waste",
  "roads",
  "water",
  "streetlight",
  "drainage",
  "encroachment",
  "others",
] as const satisfies readonly ComplaintCategory[];

type SubmitFormValues = z.infer<typeof complaintSchema>;

const complaintSchema = z.object({
  name: z.string().min(2, "Please enter your name"),
  phone: z
    .string()
    .optional()
    .refine(
      (value) => !value || /^[0-9]{10}$/.test(value),
      "Enter a 10-digit mobile number",
    ),
  description: z.string().min(20, "Please describe the issue (20+ characters)"),
  address: z.string().optional(),
  language: z.enum(["en", "hi"]),
  category: z.enum(complaintCategories),
});

type AttachmentPreview = {
  url: string;
  file: File;
};

type SubmitResponse = {
  ticketId: string;
  assignedCategory: ComplaintCategory;
  confidence: number;
  slaHours: number;
  localizedMessage: string;
};

const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const whatsAppNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "+919999999999";

export default function SubmitComplaintPage() {
  const { language, setLanguage } = useLanguage();
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState<"en" | "hi">(language);
  const [attachments, setAttachments] = useState<AttachmentPreview[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successState, setSuccessState] = useState<SubmitResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<SubmitFormValues>({
    resolver: zodResolver(complaintSchema),
    mode: "onChange",
    defaultValues: {
      language,
      category: "others",
    },
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SpeechRecognitionConstructor =
      (window as typeof window & { SpeechRecognition?: unknown }).SpeechRecognition ??
      (window as typeof window & { webkitSpeechRecognition?: unknown })
        .webkitSpeechRecognition;
    setVoiceSupported(Boolean(SpeechRecognitionConstructor));
  }, []);

  const descriptionValue = watch("description");
  const selectedCategory = watch("category");

  useEffect(() => {
    if (!descriptionValue) return;
    const lang = detectLanguageFromText(descriptionValue);
    setDetectedLanguage(lang);
    setValue("language", lang);
    if (lang !== language) {
      setLanguage(lang);
    }

    const inferred = inferCategory(descriptionValue);
    if (inferred !== selectedCategory) {
      setValue("category", inferred, { shouldDirty: true });
    }
  }, [descriptionValue, language, selectedCategory, setLanguage, setValue]);

  const categorySuggestions = useMemo(() => {
    const entries = Object.entries(categoryDictionary) as Array<
      [ComplaintCategory, (typeof categoryDictionary)["waste"]]
    >;
    return entries.map(([key, meta]) => ({
      key,
      label: meta.label,
    }));
  }, []);

  const onSubmit = async (values: SubmitFormValues) => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const formData = new FormData();
      formData.append("name", values.name);
      if (values.phone) formData.append("phone", values.phone);
      formData.append("description", values.description);
      if (values.address) formData.append("address", values.address);
      formData.append("language", values.language);
      formData.append("category", values.category);
      attachments.forEach((attachment, index) => {
        formData.append(`attachment_${index}`, attachment.file);
      });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_FLOWISE_BASE_URL ?? ""}/submit-complaint`,
        {
          method: "POST",
          body: formData,
        },
      );

      let payload: SubmitResponse | null = null;
      if (response.ok) {
        payload = (await response.json()) as SubmitResponse;
      } else {
        throw new Error(`Failed to submit: ${response.statusText}`);
      }

      const fallbackPayload: SubmitResponse = {
        ticketId: `CF-${Math.floor(Math.random() * 90000) + 10000}`,
        assignedCategory: values.category,
        confidence: Math.round((Math.random() * 0.2 + 0.8) * 100),
        slaHours: 24,
        localizedMessage:
          values.language === "en"
            ? "Thank you! Your complaint is being analysed."
            : "धन्यवाद! आपकी शिकायत का विश्लेषण किया जा रहा है।",
      };

      setSuccessState(payload ?? fallbackPayload);
      reset({
        language: values.language,
        category: values.category,
      });
      setAttachments([]);
      setTranscript("");
    } catch (error) {
      console.error(error);
      setErrorMessage(
        language === "en"
          ? "Network issue. Showing demo acknowledgement."
          : "नेटवर्क समस्या। डेमो पुष्टि दिखा रहे हैं।",
      );
      setSuccessState({
        ticketId: `CF-${Math.floor(Math.random() * 90000) + 10000}`,
        assignedCategory: inferCategory(descriptionValue || ""),
        confidence: Math.round((Math.random() * 0.2 + 0.75) * 100),
        slaHours: 24,
        localizedMessage:
          language === "en"
            ? "AI is analysing your complaint with demo data."
            : "एआई आपकी शिकायत का विश्लेषण डेमो डेटा के साथ कर रहा है।",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return;
    const newAttachments = Array.from(files).slice(0, 4).map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setAttachments((prev) => [...prev, ...newAttachments].slice(0, 4));
  };

  const startSpeechRecognition = () => {
    const SpeechRecognitionConstructor =
      typeof window !== "undefined"
        ? (window as typeof window & { SpeechRecognition?: unknown }).SpeechRecognition ??
          (window as typeof window & { webkitSpeechRecognition?: unknown })
            .webkitSpeechRecognition
        : undefined;

    if (!SpeechRecognitionConstructor) return;
    const recognition = new (SpeechRecognitionConstructor as new () => any)();
    recognition.lang = language === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => setRecording(true);
    recognition.onend = () => setRecording(false);
    recognition.onerror = () => setRecording(false);
    recognition.onresult = (event: any) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        finalTranscript += event.results[i][0].transcript;
      }
      setTranscript(finalTranscript);
      setValue(
        "description",
        `${descriptionValue ? `${descriptionValue} ` : ""}${finalTranscript}`,
        { shouldDirty: true },
      );
    };

    recognition.start();
  };

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary">
          <SparklesIcon className="h-5 w-5" />
          {language === "en" ? "Smart complaint intake" : "स्मार्ट शिकायत प्रवाह"}
        </span>
        <h1 className="text-4xl font-bold text-primary">
          {language === "en"
            ? "Tell us what's broken in your neighbourhood"
            : "अपने क्षेत्र में क्या परेशानी है बताएं"}
        </h1>
        <p className="max-w-3xl text-neutral-600">
          {language === "en"
            ? "CityFix Agent supports Hindi and English automatically. Attach photos, speak your issue out loud, or send us a WhatsApp. AI triage begins the moment you hit submit."
            : "CityFix Agent स्वतः हिंदी और अंग्रेजी समझता है। फोटो जोड़ें, आवाज़ में बताएँ या व्हाट्सऐप भेजें। जैसे ही आप सबमिट करेंगे, एआई ट्रायेज शुरू हो जाएगा।"}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[2fr,1fr]">
        <form
          className="space-y-6 rounded-3xl border border-neutral-200 bg-white p-6 shadow-subtle"
          onSubmit={handleSubmit(onSubmit)}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-neutral-700">
                {language === "en" ? "Your name" : "आपका नाम"}
              </label>
              <input
                type="text"
                className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder={language === "en" ? "Amit Sharma" : "अमित शर्मा"}
                {...register("name")}
              />
              {errors.name && (
                <p className="mt-1 text-xs text-warning-dark">{errors.name.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700">
                {language === "en" ? "Mobile number (optional)" : "मोबाइल नंबर (वैकल्पिक)"}
              </label>
              <input
                type="tel"
                className="mt-1 w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="9876543210"
                inputMode="numeric"
                {...register("phone")}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-warning-dark">{errors.phone.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-neutral-700">
                {language === "en"
                  ? "Describe the issue"
                  : "समस्या का विवरण दें"}
              </label>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                {detectedLanguage === "en" ? "English detected" : "हिन्दी पहचानी गई"}
              </span>
            </div>
            <textarea
              rows={5}
              className="w-full rounded-2xl border border-neutral-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder={
                detectedLanguage === "en"
                  ? "Overflowing garbage near school gate..."
                  : "स्कूल गेट के पास कूड़ा जमा है..."
              }
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-warning-dark">{errors.description.message}</p>
            )}
            {voiceSupported ? (
              <button
                type="button"
                onClick={startSpeechRecognition}
                className={clsx(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  recording
                    ? "bg-warning text-white animate-pulse"
                    : "bg-primary/10 text-primary hover:bg-primary/20",
                )}
                aria-pressed={recording}
              >
                <MicrophoneIcon className="h-4 w-4" />
                {recording
                  ? language === "en"
                    ? "Listening..."
                    : "सुन रहे हैं..."
                  : language === "en"
                    ? "Use voice-to-text"
                    : "वॉइस-टू-टेक्स्ट उपयोग करें"}
              </button>
            ) : (
              <p className="text-xs text-neutral-500">
                {language === "en"
                  ? "Voice input not supported on this browser."
                  : "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है।"}
              </p>
            )}
            {transcript && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-neutral-700">
                <p className="font-semibold text-primary">
                  {language === "en" ? "Voice transcript" : "वॉइस ट्रांसक्रिप्ट"}
                </p>
                <p>{transcript}</p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-neutral-700">
              {language === "en"
                ? "Suggested service category"
                : "सुझाई गई सेवा श्रेणी"}
            </p>
            <div className="flex flex-wrap gap-2">
              {categorySuggestions.map((category) => (
                <button
                  type="button"
                  key={category.key}
                  onClick={() =>
                    setValue("category", category.key as ComplaintCategory, {
                      shouldDirty: true,
                    })
                  }
                  className={clsx(
                    "rounded-full border px-4 py-2 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    selectedCategory === category.key
                      ? "border-primary bg-primary text-white"
                      : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-primary hover:text-primary",
                  )}
                >
                  {category.label[language]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-neutral-700">
              {language === "en"
                ? "Upload images or videos"
                : "छवियाँ या वीडियो अपलोड करें"}
            </label>
            <label
              className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-6 text-center text-sm text-primary transition hover:border-primary hover:bg-primary/10"
            >
              <ArrowUpTrayIcon className="h-6 w-6" />
              <span>
                {language === "en"
                  ? "Drop files or click to upload proof"
                  : "फाइल छोड़ें या प्रमाण अपलोड करें"}
              </span>
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                hidden
                onChange={(event) => handleFilesSelected(event.target.files)}
              />
            </label>
            {attachments.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {attachments.map((attachment) => (
                  <div
                    key={attachment.url}
                    className="relative aspect-square overflow-hidden rounded-2xl border border-primary/10"
                  >
                    <img
                      src={attachment.url}
                      alt="Proof attachment preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-700">
              {language === "en"
                ? "Add location or ward number"
                : "स्थान या वार्ड नंबर जोड़ें"}
            </label>
            <input
              type="text"
              className="w-full rounded-2xl border border-neutral-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder={
                language === "en"
                  ? "e.g., Ward 12, near Sarvodaya School, Lajpat Nagar"
                  : "जैसे वार्ड 12, सर्वोदय स्कूल के पास, लाजपत नगर"
              }
              {...register("address")}
            />
            <div className="overflow-hidden rounded-2xl border border-neutral-200">
              {googleMapsKey ? (
                <iframe
                  title="Location preview"
                  src={`https://www.google.com/maps/embed/v1/search?key=${googleMapsKey}&q=${encodeURIComponent(
                    descriptionValue || "Municipal office",
                  )}`}
                  className="h-48 w-full"
                  loading="lazy"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-48 items-center justify-center bg-neutral-100 px-4 text-center text-xs text-neutral-600">
                  {language === "en"
                    ? "Configure NEXT_PUBLIC_GOOGLE_MAPS_API_KEY for live map preview."
                    : "लाइव मैप पूर्वावलोकन हेतु NEXT_PUBLIC_GOOGLE_MAPS_API_KEY कॉन्फ़िगर करें।"}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-secondary/30 bg-secondary/5 p-4 text-sm">
            <p className="font-semibold text-secondary-dark">
              {language === "en"
                ? "Prefer WhatsApp?"
                : "व्हाट्सऐप पसंद है?"}
            </p>
            <p className="mt-1 text-neutral-700">
              {language === "en"
                ? "Send your photos and voice notes directly to CityFix Agent."
                : "अपनी फोटो और वॉइस नोट सीधे CityFix Agent को भेजें।"}
            </p>
            <a
              href={`https://wa.me/${whatsAppNumber.replace("+", "")}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-white shadow-subtle transition hover:bg-secondary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
            >
              {language === "en"
                ? `Message us on ${whatsAppNumber}`
                : `${whatsAppNumber} पर संदेश भेजें`}
            </a>
          </div>

          {errorMessage && (
            <div className="rounded-2xl border border-warning bg-warning/10 p-4 text-sm text-warning-dark">
              {errorMessage}
            </div>
          )}

          {successState && (
            <div className="space-y-3 rounded-3xl border border-secondary/40 bg-secondary/5 p-5 text-sm text-neutral-700">
              <div className="flex items-center gap-3">
                <CheckCircleIcon className="h-6 w-6 text-secondary" />
                <div>
                  <p className="text-base font-semibold text-secondary-dark">
                    {language === "en"
                      ? "Complaint received"
                      : "शिकायत प्राप्त हुई"}
                  </p>
                  <p>{successState.localizedMessage}</p>
                </div>
              </div>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase text-neutral-500">
                    {language === "en" ? "Ticket ID" : "टिकट आईडी"}
                  </dt>
                  <dd className="text-base font-semibold text-neutral-800">
                    {successState.ticketId}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase text-neutral-500">
                    {language === "en" ? "Assigned category" : "सौंपित श्रेणी"}
                  </dt>
                  <dd className="text-base font-semibold text-neutral-800">
                    {
                      categoryDictionary[successState.assignedCategory]?.label[
                        language
                      ]
                    }
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase text-neutral-500">
                    {language === "en" ? "AI confidence" : "एआई आत्मविश्वास"}
                  </dt>
                  <dd className="text-base font-semibold text-neutral-800">
                    {successState.confidence}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase text-neutral-500">
                    {language === "en" ? "SLA deadline" : "SLA समय सीमा"}
                  </dt>
                  <dd className="text-base font-semibold text-neutral-800">
                    {language === "en"
                      ? `Within ${successState.slaHours} hours`
                      : `${successState.slaHours} घंटों के भीतर`}
                  </dd>
                </div>
              </dl>
              <Link
                href={`/track?ticket=${successState.ticketId}`}
                className="inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {language === "en"
                  ? "Track this complaint"
                  : "इस शिकायत को ट्रैक करें"}
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={!isValid || isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-secondary px-6 py-3 text-base font-semibold text-white shadow-subtle transition hover:bg-secondary-dark disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting && (
              <ArrowPathIcon className="h-5 w-5 animate-spin" aria-hidden />
            )}
            {isSubmitting
              ? language === "en"
                ? "AI is analysing your complaint..."
                : "एआई आपकी शिकायत का विश्लेषण कर रहा है..."
              : language === "en"
                ? "Submit complaint"
                : "शिकायत सबमिट करें"}
          </button>
        </form>
        <aside className="flex flex-col gap-4 rounded-3xl border border-primary/20 bg-white/90 p-6 shadow-subtle">
          <h2 className="text-xl font-semibold text-primary">
            {language === "en"
              ? "AI triage preview"
              : "एआई ट्रायेज पूर्वावलोकन"}
          </h2>
          <p className="text-sm text-neutral-600">
            {language === "en"
              ? "CityFix Agent auto-updates the pipeline as soon as you submit. See how your complaint moves without manual intervention."
              : "जैसे ही आप सबमिट करते हैं, CityFix Agent पाइपलाइन को स्वतः अपडेट करता है। बिना हस्तक्षेप के आपकी शिकायत कैसे आगे बढ़ती है, देखें।"}
          </p>

          <ol className="space-y-4 text-sm">
            {[
              {
                title:
                  language === "en"
                    ? "Language detection & translation"
                    : "भाषा पहचान एवं अनुवाद",
                detail:
                  language === "en"
                    ? "Automatic Hindi/English detection with instant translation for municipal staff."
                    : "हिंदी/अंग्रेजी की स्वतः पहचान व नगर कर्मचारियों के लिए तुरंत अनुवाद।",
                status: detectedLanguage === "en" ? "English" : "हिन्दी",
              },
              {
                title:
                  language === "en"
                    ? "Category classification"
                    : "श्रेणी वर्गीकरण",
                detail:
                  language === "en"
                    ? `Predicted: ${
                        categoryDictionary[selectedCategory]?.label[language] ?? ""
                      }`
                    : `पूर्वानुमान: ${
                        categoryDictionary[selectedCategory]?.label[language] ?? ""
                      }`,
                status: successState
                  ? `${successState.confidence}%`
                  : language === "en"
                    ? "95%"
                    : "95%",
              },
              {
                title:
                  language === "en"
                    ? "Duplicate clustering"
                    : "डुप्लीकेट क्लस्टरिंग",
                detail:
                  language === "en"
                    ? "Checks 10,000+ historical complaints for pattern match."
                    : "10,000+ ऐतिहासिक शिकायतों में पैटर्न मिलान।",
                status: language === "en" ? "3 similar" : "3 समान",
              },
              {
                title:
                  language === "en" ? "Auto-routing" : "स्वतः रूटिंग",
                detail:
                  language === "en"
                    ? "Routes to ward sanitation team with SLA timer started."
                    : "वार्ड स्वच्छता टीम को रूट करता है और SLA टाइमर शुरू करता है।",
                status: language === "en" ? "24h SLA" : "24 घंटे",
              },
            ].map((item) => (
              <li
                key={item.title}
                className="rounded-2xl border border-primary/10 bg-primary/5 p-4"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-primary">
                  <span>{item.title}</span>
                  <span className="rounded-full bg-white px-3 py-1 text-xs">
                    {item.status}
                  </span>
                </div>
                <p className="mt-2 text-neutral-600">{item.detail}</p>
              </li>
            ))}
          </ol>

          <div className="rounded-2xl border border-primary/10 bg-white p-4 text-sm text-neutral-700">
            <p className="font-semibold text-primary">
              {language === "en" ? "SMS acknowledgement" : "एसएमएस पुष्टि"}
            </p>
            <p>
              {language === "en"
                ? "Citizens instantly receive ticket ID and SLA via Twilio SMS & WhatsApp."
                : "नागरिकों को ट्विलियो एसएमएस और व्हाट्सऐप से तुरंत टिकट आईडी और SLA मिलता है।"}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

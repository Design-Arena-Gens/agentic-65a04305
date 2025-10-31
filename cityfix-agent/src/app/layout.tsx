import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/context/language-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const noto = Noto_Sans_Devanagari({
  variable: "--font-noto",
  subsets: ["devanagari", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://agentic-65a04305.vercel.app"),
  title: "CityFix Agent | Autonomous Civic Complaint Management",
  description:
    "Report, track, and resolve city complaints through CityFix Agent—India's first autonomous AI civic management system.",
  openGraph: {
    title: "CityFix Agent",
    description:
      "Autonomous civic complaint management for Indian smart cities with AI transparency and multilingual UX.",
    url: "https://agentic-65a04305.vercel.app",
    siteName: "CityFix Agent",
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${noto.variable}`}>
        <LanguageProvider>
          <div className="flex min-h-screen flex-col bg-hero-gradient">
            <SiteHeader />
            <main className="flex-1 bg-white/90">
              <div className="bg-hero-gradient">
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                  {children}
                </div>
              </div>
            </main>
            <SiteFooter />
          </div>
        </LanguageProvider>
      </body>
    </html>
  );
}

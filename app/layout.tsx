import Link from "next/link";
import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Header } from "@/components/Header";
import { MarketStrip } from "@/components/MarketStrip";
import { getProgress, getViewer } from "@/lib/data";
import { getGauges } from "@/lib/market";
import "./globals.css";

export const dynamic = "force-dynamic";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz"] });

export const metadata: Metadata = {
  title: "Decoded: Finance news, translated",
  description: "The day's biggest financial news, explained in plain English for people who never studied finance.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [viewer, gauges, progress] = await Promise.all([getViewer(), getGauges(), getProgress()]);
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <Header email={viewer.user?.email ?? null} streak={viewer.streak} level={progress?.level ?? null} authEnabled={viewer.authEnabled} plus={viewer.plus} />
        <MarketStrip initial={gauges} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted sm:flex-row sm:justify-between sm:px-6">
            <p>For readers 16 and up. Educational content, not financial advice. Stories are original explanations; each links to its source.</p>
            <p>
              Market data from Finnhub. Prices may be delayed. ·{" "}
              <Link href="/privacy" className="underline hover:text-ink">
                Privacy
              </Link>{" "}
              ·{" "}
              <Link href="/terms" className="underline hover:text-ink">
                Terms
              </Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

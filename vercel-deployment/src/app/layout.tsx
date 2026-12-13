import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ReactQueryProvider } from "@/components/providers/react-query-provider";
import { AuthProvider } from "@/components/auth/AuthProvider";
import AuthHashHandler from "@/components/auth/AuthHashHandler";
import { Toaster } from "react-hot-toast";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import StagingBanner from "@/components/layout/staging-banner";
import BetaBanner from "@/components/layout/beta-banner";
import { SITE_URL, GOOGLE_SITE_VERIFICATION } from "@/lib/siteUrl";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

const DESCRIPTION = "One prompt, several LLMs, one scored and merged answer. Bring your own provider keys.";

export const metadata: Metadata = {
  // Drives every canonical and OpenGraph URL on the site. See lib/siteUrl.ts
  // for why this must not be a hardcoded preview domain.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MultiLLM - Ensemble AI Platform",
    template: "%s — MultiLLM",
  },
  description: DESCRIPTION,
  alternates: {
    // Without an explicit canonical, a page reachable on more than one domain
    // (apex vs www vs the *.vercel.app deploy URL) looks like duplicate
    // content and Google picks a winner itself -- historically the vercel.app
    // one, since that is what metadataBase used to advertise.
    canonical: "/",
  },
  openGraph: {
    title: "MultiLLM - Ensemble AI Platform",
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "MultiLLM",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MultiLLM - Ensemble AI Platform",
    description: DESCRIPTION,
  },
  // Renders <meta name="google-site-verification"> only when the token is
  // configured, which is one of the ways to verify the property in Search
  // Console (DNS TXT is the other, and survives hosting changes better).
  ...(GOOGLE_SITE_VERIFICATION ? { verification: { google: GOOGLE_SITE_VERIFICATION } } : {}),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* Runs synchronously before first paint — no flash of wrong theme. */}
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('theme');if(s==='dark'||(!s&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})()`,
          }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans`}>
        <AuthProvider>
          <AuthHashHandler />
          <ReactQueryProvider>
            <StagingBanner />
            <BetaBanner />
            <Header />
            <main className="min-h-screen bg-white">
              {children}
            </main>
            <Footer />
          </ReactQueryProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "rgb(var(--surface))",
                color: "rgb(var(--ink-700))",
                border: "1px solid rgb(var(--ink-200))",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}

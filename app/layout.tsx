import type { Metadata } from "next";
import { cookies } from "next/headers";
import { IBM_Plex_Mono, Inter, Libre_Baskerville, Space_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { BRAND_LOGO_PATH } from "../lib/brand";
import { I18nProvider } from "../lib/i18n";
import {
  standardShareSocialMetadata,
  UNSYS_STANDARD_SHARE_DESCRIPTION,
  unsysRootHtmlMetadata,
} from "@/lib/og/standard";
import {
  HOSTED_APPEARANCE_BOOT_SCRIPT,
  HOSTED_APPEARANCE_DEFAULT,
  HOSTED_APPEARANCE_STORAGE_KEY,
  parseHostedAppearance,
} from "@/lib/hosted-appearance";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-arch-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-arch-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-arch-mono",
  display: "swap",
});

const libreBaskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-rookmere-serif",
  display: "swap",
});

const standardSocial = standardShareSocialMetadata({
  url: "https://uncertain.systems",
});
const rootHtml = unsysRootHtmlMetadata();

export const metadata: Metadata = {
  title: rootHtml.title,
  description: rootHtml.description,
  keywords: [
    "knowledge building on autopilot",
    "build understanding",
    "knowledge verification",
    "knowledge mapping",
    "think aloud protocol",
    "process-based knowledge verification",
    "genuine human cognition",
    "workplace knowledge verification",
    "immersive learning environment",
    "LMS integration API",
    "knowledge gap analysis",
    "educational technology",
  ],
  metadataBase: new URL("https://uncertain.systems"),
  icons: {
    icon: BRAND_LOGO_PATH,
    shortcut: BRAND_LOGO_PATH,
    apple: BRAND_LOGO_PATH,
  },
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "https://uncertain.systems",
  },
  openGraph: standardSocial.openGraph,
  twitter: standardSocial.twitter,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

// JSON-LD structured data for Organization
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Uncertain Systems",
  url: "https://uncertain.systems",
  description: UNSYS_STANDARD_SHARE_DESCRIPTION,
  founder: {
    "@type": "Person",
    name: "Daniel Colomer",
  },
  sameAs: [
    "https://x.com/uncertainsys",
  ],
};

// JSON-LD structured data for SoftwareApplication
const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Uncertain Systems",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  description: UNSYS_STANDARD_SHARE_DESCRIPTION,
  featureList: [
    "Workspaces",
    "Proof-of-Work Embeddings API — process trace analysis",
    "Embeddable Knowledge Verification Protocols",
    "Continuous verification and gap analysis",
    "Proof-of-Work API for LMS integration",
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const stored = (await cookies()).get(HOSTED_APPEARANCE_STORAGE_KEY)?.value;
  const appearance = parseHostedAppearance(stored) ?? HOSTED_APPEARANCE_DEFAULT;
  return (
    <html
      lang="en"
      data-hosted-appearance={appearance}
      style={{ colorScheme: appearance }}
      className={`${spaceGrotesk.variable} ${inter.variable} ${ibmPlexMono.variable} ${libreBaskerville.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: HOSTED_APPEARANCE_BOOT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(softwareSchema),
          }}
        />
      </head>
      <body className="antialiased min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:border focus:border-white focus:bg-black focus:px-3 focus:py-2 focus:text-xs focus:text-white"
        >
          Skip to main content
        </a>
        <I18nProvider>
          <div id="main-content">{children}</div>
        </I18nProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

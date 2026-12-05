import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";
import { publicEnv } from "@/lib/env";
import { IconDefs } from "@/components/gua/icons";

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: "Growing Up Academy | Ready for Life.",
    template: "%s | Growing Up Academy",
  },
  description:
    "Growing Up Academy teaches children the lessons of life, not just the lessons of school: manners, kindness, confidence, money skills and independence.",
  applicationName: "Growing Up Academy",
  manifest: "/manifest.webmanifest",
  openGraph: {
    siteName: "Growing Up Academy",
    type: "website",
    images: [{ url: "/brand/growing-up-academy-logo-kids.png", width: 1536, height: 1024, alt: "Growing Up Academy. Ready for Life." }],
  },
  robots: { index: false, follow: false }, // Pre-launch: keep out of search engines until launch is authorized.
};

export const viewport: Viewport = {
  themeColor: "#36b0f5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
        >
          Skip to content
        </a>
        <IconDefs />
        {children}
      </body>
    </html>
  );
}

import { asset } from "@/lib/basePath";
import * as React from "react"
import { Geist, Geist_Mono, Roboto, Plus_Jakarta_Sans, Lilita_One } from 'next/font/google';
import { ThemeProvider } from "../components/themeprovider";
import SmoothScroll from "../components/motion/SmoothScroll";
import type { Viewport, Metadata } from "next";
import './globals.css';

export const viewport: Viewport = {
  themeColor: "#191970",
  width: "device-width",
  initialScale: 1.0,
  maximumScale: 1.0,
  userScalable: false,
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const comic = Lilita_One({ variable: '--font-comic', subsets: ['latin'], weight: '400' });

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const roboto = Roboto({
  variable: '--font-roboto',
  subsets: ['latin'],
  weight: ['400', '700'],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const APP_NAME = "Margin";
const APP_DESCRIPTION = "Attendance, marks, timetable and the mess menu from VTOP";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: APP_NAME,
    template: "%s · Margin",
  },
  description: APP_DESCRIPTION,
  manifest: asset("/manifest.json"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: asset('/margin-mark.svg'),
    shortcut: asset('/margin-mark.svg'),
    apple: asset('/logo.png')
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${roboto.variable} ${jakarta.variable} ${comic.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          forcedTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <SmoothScroll>{children}</SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}

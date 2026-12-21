import type { Metadata } from "next";
import { Instrument_Serif, Anton, Lora } from "next/font/google";
import { GeistMono } from "geist/font/mono";
import { PageLoader } from "@/components/PageLoader";
import "./globals.css";

const instrument = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
  weight: "400",
  style: ["normal", "italic"],
});

const anton = Anton({
  subsets: ["latin"],
  variable: "--font-anton-var",
  display: "swap",
  weight: "400",
});

const lora = Lora({
  subsets: ["latin", "cyrillic"],
  variable: "--font-lora",
  display: "swap",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Dmitrii Fokeev — Instructor · Web Design, Development & AI",
  description:
    "Over 20 online courses on web design, web development, AI, and the creative tools that power them. 29,000+ learners worldwide, 4.83 average rating.",
  openGraph: {
    title: "Dmitrii Fokeev — Online Course Instructor",
    description:
      "Web design, web development & AI courses. 29,000+ learners, 11,000+ reviews.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${anton.variable} ${lora.variable} ${GeistMono.variable}`}
    >
      <body>
        <PageLoader>{children}</PageLoader>
      </body>
    </html>
  );
}

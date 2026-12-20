import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Avenir — A world beyond borders.",
    template: "%s | Avenir",
  },
  description:
    "International higher education discovery, side-by-side comparison, verified admissions requirements, financial estimation, and application management.",
  keywords: [
    "international higher education",
    "university comparison",
    "study abroad admissions",
    "scholarships",
    "application tracker",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F9FC] text-[#111827] flex flex-col selection:bg-[#244FD1] selection:text-[#F7F9FC]">
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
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
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F7F5] text-[#191919] flex flex-col selection:bg-[#242424] selection:text-[#F7F7F5]">
        {children}
      </body>
    </html>
  );
}

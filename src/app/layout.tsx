import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Newsreader } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});
const newsreader = Newsreader({
  variable: "--font-newsreader",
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
      className={`${jakarta.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F5F7] text-[#1B1720] flex flex-col selection:bg-[#8A263F] selection:text-[#F6F5F7]">
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { PublicSessionProvider } from "@/components/layout/PublicSession";
import { SiteFooter } from "@/components/layout/SiteFooter";
import mediaManifest from "@/data/media-manifest.json";

export const metadata: Metadata = { title: "Photo credits | Avenir", description: "Original photographers, open licenses and source files for Avenir campus and destination imagery." };

type Credit = { label: string; category: string; src: string; title: string; artist: string; license: string; licenseUrl: string; commonsUrl: string; caption?: string };
const credits: Credit[] = Object.values(mediaManifest);

export default function PhotoCreditsPage() {
  return (
    <PublicSessionProvider>
      <div className="min-h-screen flex flex-col bg-canvas text-ink">
        <SiteHeader user={null} activePath="/photo-credits" />
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 py-10 sm:px-8 lg:py-14">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Photo credits</h1>
          <p className="mt-3 max-w-2xl text-sm text-ink-secondary">Photographs are sourced from Wikimedia Commons under open licenses. Avenir resizes and compresses local copies and crops them for display.</p>
          {["universities", "destinations", "editorial"].map(category => (
            <section key={category} className="mt-10">
              <h2 className="text-lg font-bold capitalize">{category}</h2>
              <ul className="mt-3 divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-white">
                {credits.filter(credit => credit.category === category).sort((a, b) => a.label.localeCompare(b.label)).map(credit => (
                  <li key={credit.src} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2 px-4 py-3.5 sm:px-5">
                    <div className="min-w-0 max-w-xl">
                      <p className="font-semibold">{credit.label}</p>
                      <p className="mt-1 text-xs text-ink-secondary">{credit.caption ?? credit.title.replace(/^File:/, "")}</p>
                      <p className="mt-1 text-xs text-ink-secondary">{credit.artist}</p>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-forest">
                      <a href={credit.commonsUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">Original photo</a>
                      {credit.licenseUrl ? <a href={credit.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">{credit.license}</a> : <span>{credit.license}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </main>
        <SiteFooter />
      </div>
    </PublicSessionProvider>
  );
}

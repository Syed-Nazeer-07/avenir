import { CampusImage } from "@/components/ui/CampusImage";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, GitCompare, Target, Award, CalendarCheck, Calculator, Bookmark } from "lucide-react";
import { HeroSearchBar } from "@/components/landing/HeroSearchBar";
import { HomeAccountLink } from "@/components/layout/PublicSession";
import { VerificationBadge } from "@/components/ui/Badge";
import { formatMoney } from "@/lib/currency/converter";
import type { FeaturedLandingProgram, LandingCountryCard, LandingTypeaheadEntry } from "@/components/landing/landing-types";

const tools = [
  { title: "Compare universities", description: "Understand tuition, requirements and duration side by side.", href: "/compare", Icon: GitCompare },
  { title: "Check your eligibility", description: "Match your academic profile against published criteria.", href: "/eligibility", Icon: Target },
  { title: "Find scholarships", description: "Explore funding, coverage and official deadlines.", href: "/scholarships", Icon: Award },
  { title: "Estimate your costs", description: "Plan tuition, living expenses and currency conversions.", href: "/financial-planner", Icon: Calculator },
  { title: "Build your shortlist", description: "Save universities and programs worth pursuing.", href: "/shortlist", Icon: Bookmark },
  { title: "Track applications", description: "Keep deadlines, documents and tasks in one workspace.", href: "/applications", Icon: CalendarCheck },
];

export function LandingShowcase({ featuredPrograms, countries, typeaheadItems, universityCount, programCount, scholarshipCount }: {
  featuredPrograms: FeaturedLandingProgram[];
  countries: LandingCountryCard[];
  typeaheadItems: LandingTypeaheadEntry[];
  universityCount: number;
  programCount: number;
  scholarshipCount: number;
}) {
  const destinations = ["united-kingdom", "united-states", "germany", "canada"]
    .map(slug => countries.find(country => country.slug === slug))
    .filter((country): country is LandingCountryCard => Boolean(country));
  return (
    <div className="bg-white text-ink">
      <section className="mx-auto max-w-[1400px] px-5 pt-8 pb-8 sm:px-8 lg:px-12 lg:pt-12">
        <div className="grid items-center gap-9 lg:grid-cols-[1.08fr_1fr] lg:gap-12 xl:gap-16">
          <div className="min-w-0">
            <h1 className="editorial-heading text-[clamp(3.35rem,6.1vw,5.6rem)] leading-[0.99] tracking-[-0.045em] text-ink">
              A world beyond <span className="text-forest">borders.</span>
            </h1>
            <p className="mt-5 max-w-[32rem] text-base leading-relaxed text-ink-secondary sm:text-lg">
              Find your university. Compare real costs and entry requirements, then plan your applications in one place.
            </p>
            <div className="mt-7">
              <HeroSearchBar typeaheadItems={typeaheadItems} />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/discover" prefetch={false} className="inline-flex h-11 items-center gap-2 rounded-lg bg-forest px-4 font-bold text-white hover:bg-forest-hover text-sm transition-colors">
                Explore the directory <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <HomeAccountLink className="text-sm font-semibold text-ink-secondary hover:text-forest" signedOutLabel="Create a free account" />
            </div>
          </div>
          <figure className="relative min-w-0 overflow-hidden rounded-[24px] bg-[#E5DED8]">
            <div className="relative aspect-[5/3] sm:aspect-[7/5] lg:aspect-[7/5]">
              <CampusImage src="/images/universities/oxford.jpg" alt="Historic limestone architecture of Radcliffe Square at the University of Oxford" fill priority fetchPriority="high" quality={82} sizes="(max-width: 1023px) 96vw, (max-width: 1400px) 44vw, 620px" className="object-cover object-center" />
              <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-black/85 via-black/25 to-transparent" aria-hidden="true" />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white sm:p-6">
                <div>
                  <p className="text-xs font-semibold text-white/85">Oxford, United Kingdom</p>
                  <p className="mt-1 text-lg font-bold sm:text-xl">University of Oxford</p>
                  <a href="https://commons.wikimedia.org/wiki/File:Oxford_-_Radcliffe_Square_-_University_Church_of_St_Mary_the_Virgin,_Brasenose_College,_Radcliffe_Camera_1737-48_by_James_Gibbs,_Bodleian_Library_%26_All_Souls_College_01.jpg" target="_blank" rel="noreferrer" className="mt-1 inline-block text-[11px] text-white/90 underline underline-offset-2">Txllxt TxllxT · CC BY-SA 4.0</a>
                </div>
                <Link href="/universities/oxford" aria-label="View University of Oxford" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-ink hover:bg-forest-soft"><ArrowUpRight size={20} /></Link>
              </figcaption>
            </div>
          </figure>
        </div>
        <dl className="mt-8 grid grid-cols-2 gap-y-4 rounded-2xl border border-hairline bg-canvas px-5 py-5 sm:grid-cols-4 sm:divide-x sm:px-0">
          {[[countries.length,"Destinations"],[universityCount,"Universities"],[programCount,"Academic programs"],[scholarshipCount,"Scholarships"]].map(([value, label]) => (
            <div key={label} className="px-3 sm:px-6 lg:px-8">
              <dd className="text-2xl font-bold tracking-tight text-ink tabular-nums sm:text-3xl">{value}</dd>
              <dt className="mt-0.5 text-xs font-semibold text-ink-secondary sm:text-sm">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {featuredPrograms.length > 0 ? (
        <section className="border-y border-hairline bg-canvas">
          <div className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12 lg:py-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Make your shortlist.</h2>
                <p className="mt-2 text-sm text-ink-secondary">Explore actual programs and compare published annual tuition.</p>
              </div>
              {featuredPrograms.length > 1 ? <a href={`/compare?${new URLSearchParams({ programs: featuredPrograms.map(program => program.id).join(",") })}`} className="inline-flex items-center gap-2 rounded-lg border border-hairline-strong bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-forest hover:text-forest transition-colors"><GitCompare size={17} aria-hidden="true" /> Compare these programs <ArrowRight size={16} /></a> : null}
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {featuredPrograms.map(program => (
                <Link key={program.id} prefetch={false} href={"/programs/" + program.slug} className="landing-card group flex flex-col overflow-hidden rounded-2xl border border-hairline bg-white">
                  <div className="relative aspect-[16/8] overflow-hidden bg-subtle">
                    <CampusImage src={program.universityImage} alt={program.universityName} fill sizes="(max-width:767px) 94vw, (max-width:1400px) 31vw, 400px" className="object-cover object-center" />
                    <div className="absolute left-3 top-3"><VerificationBadge status={program.verificationStatus} /></div>
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <p className="text-xs font-semibold text-forest">{program.universityName} · {program.countryName}</p>
                    <h3 className="mt-2 min-h-[2.7rem] text-base font-bold leading-snug text-ink">{program.name}</h3>
                    <div className="mt-4 flex items-end justify-between gap-4 border-t border-hairline pt-3">
                      <div><p className="text-[11px] font-semibold text-ink-muted">Annual tuition</p><p className="mt-0.5 font-bold text-ink tabular-nums">{formatMoney(program.tuitionAnnualAmount, program.currency)}</p></div>
                      <div className="flex items-center gap-3"><span className="text-xs font-medium text-ink-secondary">{program.durationMonths} months</span><ArrowUpRight size={17} className="text-forest" aria-hidden="true" /></div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-b border-hairline bg-white">
        <div className="mx-auto max-w-[1400px] px-5 py-9 sm:px-8 lg:px-12 lg:py-11">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Explore {countries.length} study destinations</h2>
              <p className="mt-2 text-sm text-ink-secondary">Find the country that works for your goals and budget.</p>
            </div>
            <Link href="/destinations" className="inline-flex items-center gap-2 text-sm font-bold text-forest hover:text-forest-hover">All destinations <ArrowRight size={17} /></Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {destinations.map(country => (
              <Link key={country.slug} href={`/destinations/${country.slug}`} prefetch={false} className="landing-card group overflow-hidden rounded-2xl border border-hairline bg-white">
                <div className="relative aspect-[16/9] overflow-hidden bg-subtle">
                  <CampusImage src={country.heroImage} alt={country.name} fill quality={75} sizes="(max-width: 1023px) 48vw, 320px" className="object-cover" />
                </div>
                <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
                  <div className="min-w-0"><h3 className="text-sm font-bold sm:text-base">{country.name}</h3><p className="mt-1 text-xs text-ink-secondary">{country.universityCount} universities</p></div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12 lg:py-12">
        <div className="grid gap-7 lg:grid-cols-[0.8fr_1.6fr] lg:items-center lg:gap-10">
          <div className="rounded-2xl bg-[#2C1B23] p-7 text-white sm:p-8">
            <h2 className="editorial-heading text-4xl leading-[1.08] sm:text-[2.85rem]">From first search to final application.</h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#EDE0E5]">Plan deadlines, track your applications and keep the details organized in one workspace.</p>
            <HomeAccountLink className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-sm font-bold text-[#2C1B23] transition-colors hover:bg-[#F6E8EC]" signedOutLabel="Get started" signedInLabel="Open workspace"><ArrowRight size={17} /></HomeAccountLink>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {tools.map(({title, description, href, Icon}) => (
              <Link key={href} href={href} prefetch={false} className="landing-card group flex items-start gap-3 rounded-xl border border-hairline bg-white p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-secondary" strokeWidth={1.65} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center justify-between gap-2 text-sm font-bold">{title}<ArrowUpRight size={15} className="shrink-0 text-ink-muted transition-colors group-hover:text-ink" aria-hidden="true" /></h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">{description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t border-hairline pt-5 text-sm text-ink-secondary sm:flex-row sm:items-center sm:justify-between">
          <p>Official sources, clearly marked missing information, and no fabricated admission probabilities.</p>
          <Link href="/discover" prefetch={false} className="font-semibold text-forest hover:text-forest-hover shrink-0">Browse verified programs <ArrowRight className="inline h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}

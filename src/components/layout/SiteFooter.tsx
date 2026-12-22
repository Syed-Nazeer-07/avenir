import Link from "next/link";
import { AvenirLogo } from "@/components/brand/AvenirLogo";

const groups = [
  { title: "Explore", links: [["Discover","/discover"],["Destinations","/destinations"],["Explore map","/explore"],["Compare","/compare"],["Scholarships","/scholarships"]] },
  { title: "Workspace", links: [["Dashboard","/dashboard"],["Eligibility","/eligibility"],["Applications","/applications"],["Cost estimator","/financial-planner"],["Roadmap","/roadmap"]] },
];
export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-canvas text-ink-secondary">
      <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 lg:px-12">
        <div className="grid gap-6 sm:grid-cols-[1fr_1fr_1fr]">
          <div><Link href="/" aria-label="Avenir home"><AvenirLogo size="md"/></Link><p className="mt-3 max-w-xs text-sm">A world beyond borders. Find, compare and plan your international education.</p></div>
          {groups.map(group => <div key={group.title}><p className="text-sm font-bold text-ink">{group.title}</p><ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">{group.links.map(([label,href]) => <li key={href}><Link href={href} className="hover:text-accent">{label}</Link></li>)}</ul></div>)}
        </div>
        <div className="mt-6 grid gap-2 border-t border-hairline pt-4 text-xs sm:grid-cols-2"><span>Confirm final requirements and deadlines with each university.</span><span className="sm:text-right">Campus photographs: Wikimedia Commons · <Link href="/photo-credits" className="underline underline-offset-2 hover:text-accent">Photo credits</Link></span></div>
      </div>
    </footer>
  );
}

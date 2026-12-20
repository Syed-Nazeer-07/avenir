import React from "react";
import Link from "next/link";
import { AvenirLogo } from "@/components/brand/AvenirLogo";

const DESTINATIONS = [
  { label: "United States", slug: "united-states" },
  { label: "United Kingdom", slug: "united-kingdom" },
  { label: "Canada", slug: "canada" },
  { label: "Germany", slug: "germany" },
  { label: "Switzerland", slug: "switzerland" },
  { label: "Australia", slug: "australia" },
  { label: "Netherlands", slug: "netherlands" },
  { label: "Singapore", slug: "singapore" },
  { label: "Sweden", slug: "sweden" },
  { label: "France", slug: "france" },
  { label: "Japan", slug: "japan" },
  { label: "Ireland", slug: "ireland" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[#DEE4ED] bg-[#F7F9FC] text-[#46546A]">
      <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 lg:px-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4 space-y-3">
            <AvenirLogo size="md" />
            <p className="text-sm leading-relaxed text-[#46546A] max-w-xs">
              A world beyond borders. Built for transparent international discovery, verified
              requirements, and structured admissions management.
            </p>
            <p className="text-xs text-[#5D6B80]">
              Catalogue spans 12 study destinations, 50 universities, 210 academic programs, and 64
              verified scholarships. Always confirm final deadlines on the host portal.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#111827]">Explore</p>
            <ul className="space-y-2">
              <li>
                <Link href="/discover" className="hover:text-[#244FD1] transition-colors">
                  University Directory
                </Link>
              </li>
              <li>
                <Link href="/destinations" className="hover:text-[#244FD1] transition-colors">
                  Study Destinations
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-[#244FD1] transition-colors">
                  Side-by-Side Compare
                </Link>
              </li>
              <li>
                <Link href="/scholarships" className="hover:text-[#244FD1] transition-colors">
                  Scholarships
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#111827]">
              Workspace
            </p>
            <ul className="space-y-2">
              <li>
                <Link href="/dashboard" className="hover:text-[#244FD1] transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link href="/eligibility" className="hover:text-[#244FD1] transition-colors">
                  Eligibility Audit
                </Link>
              </li>
              <li>
                <Link href="/applications" className="hover:text-[#244FD1] transition-colors">
                  Application Tracker
                </Link>
              </li>
              <li>
                <Link href="/financial-planner" className="hover:text-[#244FD1] transition-colors">
                  Cost Estimator
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="hover:text-[#244FD1] transition-colors">
                  Admissions Roadmap
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#111827]">
              12 Study Destinations
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
              {DESTINATIONS.map((dest) => (
                <Link
                  key={dest.slug}
                  href={`/destinations/${dest.slug}`}
                  className="hover:text-[#244FD1] transition-colors truncate"
                >
                  {dest.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[#DEE4ED] pt-6 text-xs text-[#5D6B80]">
          <span>Avenir Education Platform · Verified admissions reference workspace.</span>
          <span>
            Campus imagery sourced from Wikimedia Commons under open Creative Commons / Public Domain licenses.
          </span>
        </div>
      </div>
    </footer>
  );
}

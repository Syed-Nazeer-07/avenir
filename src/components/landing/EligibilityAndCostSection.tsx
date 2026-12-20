import React from "react";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export function EligibilityAndCostSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section className="border-b border-[#E2E2DF] bg-[#F7F7F5]">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <Reveal className="space-y-5 lg:col-span-6">
            <h2 className="font-serif text-3xl text-[#191919] sm:text-4xl">
              Understand requirements and costs
            </h2>
            <p className="text-sm leading-relaxed text-[#494949] sm:text-base">
              Admissions selectivity cannot be reduced to fabricated percentages. Avenir checks your
              stored GPA, IELTS/TOEFL, and GRE profile fields strictly against verified criteria and
              separates confirmed tuition schedules from editable monthly accommodation and visa
              estimates.
            </p>

            <div className="space-y-2.5 pt-2">
              {[
                {
                  status: "Meets minimum threshold",
                  detail: "TOEFL 108 meets CMU SCS 100 and ETH Zurich 100 requirements.",
                  tone: "border-[#C3DFD0] bg-[#FFFFFF]",
                  tag: "bg-[#E8F2ED] text-[#1D5C43]",
                },
                {
                  status: "Requires holistic review",
                  detail: "MIT Course 6-3 and Stanford MSCS publish no hard minimum GPA cutoff.",
                  tone: "border-[#E8D5B2] bg-[#FFFFFF]",
                  tag: "bg-[#F7EFE0] text-[#7E5514]",
                },
                {
                  status: "Confirmed vs. estimated costs",
                  detail:
                    "Explicitly labels statutory tuition apart from housing, transit, health cover, and multi-year totals.",
                  tone: "border-[#E2E2DF] bg-[#FFFFFF]",
                  tag: "bg-[#F0F0EE] text-[#494949]",
                },
              ].map((row) => (
                <div key={row.status} className={cn("rounded-lg border p-4", row.tone)}>
                  <span
                    className={cn(
                      "inline-block rounded px-2 py-0.5 text-[11px] font-semibold",
                      row.tag,
                    )}
                  >
                    {row.status}
                  </span>
                  <p className="mt-1.5 text-sm text-[#494949]">{row.detail}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="lg:col-span-6" delay={0.08}>
            <Card className="space-y-5 p-6 sm:p-7">
              <div className="flex items-center justify-between border-b border-[#E2E2DF] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                    Cost Ledger Example
                  </p>
                  <h3 className="mt-0.5 text-lg font-semibold text-[#191919]">
                    ETH Zurich — MSc Computer Science (24-mo benchmark)
                  </h3>
                </div>
                <Badge tone="gold">CHF / INR</Badge>
              </div>

              <div className="space-y-3 text-sm">
                {[
                  {
                    label: "Annual tuition & semester fees",
                    tag: "Confirmed institutional fee",
                    amount: "CHF 4,380",
                  },
                  {
                    label: "Zurich student housing estimate (12 mo)",
                    tag: "Estimated (overrideable)",
                    amount: "CHF 10,800",
                  },
                  {
                    label: "Food, transit & mandatory Swiss health cover",
                    tag: "Estimated (overrideable)",
                    amount: "CHF 10,200",
                  },
                  {
                    label: "Cantonal visa & residence permit margin",
                    tag: "Estimated",
                    amount: "CHF 450",
                  },
                ].map((line) => (
                  <div
                    key={line.label}
                    className="flex items-center justify-between gap-4 border-b border-[#F0F0EE] pb-2.5"
                  >
                    <div>
                      <p className="font-medium text-[#191919]">{line.label}</p>
                      <p className="text-[11px] text-[#626262]">{line.tag}</p>
                    </div>
                    <span className="font-mono font-medium text-[#191919] tabular-nums">
                      {line.amount}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2">
                  <span className="font-semibold text-[#242424]">
                    Estimated annual net requirement
                  </span>
                  <span className="font-mono text-base font-bold text-[#242424] tabular-nums">
                    CHF 25,830
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link href={isAuthenticated ? "/match" : "/auth?mode=register"}>
                  <Button size="sm">Open Avenir Match</Button>
                </Link>
                <Link href={isAuthenticated ? "/eligibility" : "/auth?mode=register"}>
                  <Button variant="secondary" size="sm">
                    Run eligibility audit
                  </Button>
                </Link>
                <Link href={isAuthenticated ? "/financial-planner" : "/auth?mode=register"}>
                  <Button variant="secondary" size="sm">
                    Cost Estimator (INR/USD)
                  </Button>
                </Link>
              </div>
            </Card>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

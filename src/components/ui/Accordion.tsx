"use client";

import React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function FaqAccordion({
  items,
}: {
  items: { id: string; question: string; answer: string }[];
}) {
  return (
    <AccordionPrimitive.Root type="single" collapsible className="divide-y divide-[#DDD8DF] border-y border-[#DDD8DF]">
      {items.map((item) => (
        <AccordionPrimitive.Item key={item.id} value={item.id} className="py-1">
          <AccordionPrimitive.Header>
            <AccordionPrimitive.Trigger
              className={cn(
                "group flex w-full items-center justify-between gap-4 py-4 text-left text-base font-medium text-[#1B1720] transition-colors hover:text-[#8A263F]",
              )}
            >
              <span>{item.question}</span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[#56505A] transition-transform duration-200 group-data-[state=open]:rotate-180"
                aria-hidden="true"
              />
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content className="overflow-hidden text-sm leading-relaxed text-[#47414C] pb-4 pr-8">
            {item.answer}
          </AccordionPrimitive.Content>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  );
}

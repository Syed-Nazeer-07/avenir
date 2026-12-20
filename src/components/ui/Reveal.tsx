import React from "react";

/** Keep content visible on the initial render and before scrolling.
 *  Decorative reveals must never delay campus photographs or text.
 */
export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return <div className={className}>{children}</div>;
}

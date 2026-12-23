import type { ReactNode } from "react";
import { useSite } from "./useSite";
import { cn } from "@/lib/utils";

/** Semi-transparent round school logo watermark behind receipts, exams, and printouts. */
export function Watermark({ children, className }: { children: ReactNode; className?: string }) {
  const { logo } = useSite();
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <img
        src={logo}
        alt=""
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(70%,22rem)] -translate-x-1/2 -translate-y-1/2 select-none rounded-full object-cover opacity-[0.07]"
      />
      <div className="relative">{children}</div>
    </div>
  );
}

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ShowcaseSlider({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const el = ref.current;
      if (!el || paused.current) return;
      if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 2) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollLeft += 1;
    }, 30);
    return () => clearInterval(id);
  }, []);
  return <div role="region" aria-label={label} onMouseEnter={() => { paused.current = true; }} onMouseLeave={() => { paused.current = false; }} onFocus={() => { paused.current = true; }} onBlur={() => { paused.current = false; }}>
    <div className="mb-3 flex justify-end gap-2">
      <Button variant="outline" size="icon" title={`Previous ${label}`} aria-label={`Previous ${label}`} onClick={() => ref.current?.scrollBy({ left: -320, behavior: "smooth" })}><ChevronLeft /></Button>
      <Button variant="outline" size="icon" title={`Next ${label}`} aria-label={`Next ${label}`} onClick={() => ref.current?.scrollBy({ left: 320, behavior: "smooth" })}><ChevronRight /></Button>
    </div>
    <div ref={ref} onTouchStart={() => { paused.current = true; }} onTouchEnd={() => { paused.current = false; }} className="no-scrollbar flex gap-4 overflow-x-auto pb-4 [&>*]:w-72 [&>*]:shrink-0">{children}</div>
  </div>;
}
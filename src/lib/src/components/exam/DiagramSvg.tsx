export type DiagramType = "triangle" | "circle" | "rectangle" | "angle";

export function DiagramSvg({ type, labels }: { type: DiagramType; labels?: string[] }) {
  const [a = "A", b = "B", c = "C", d = "D"] = labels ?? [];
  return (
    <div className="my-3 flex justify-center rounded-lg border bg-card p-3">
      <svg viewBox="0 0 220 140" className="h-32 w-auto stroke-primary" fill="none" strokeWidth={2}>
        {type === "triangle" && (
          <>
            <polygon points="110,18 30,118 190,118" fill="hsl(var(--primary) / 0.08)" />
            <text x="106" y="13" className="fill-foreground text-[12px] font-bold">{a}</text>
            <text x="15" y="128" className="fill-foreground text-[12px] font-bold">{b}</text>
            <text x="195" y="128" className="fill-foreground text-[12px] font-bold">{c}</text>
          </>
        )}
        {type === "circle" && (
          <>
            <circle cx="110" cy="70" r="50" fill="hsl(var(--primary) / 0.08)" />
            <circle cx="110" cy="70" r="2.5" className="fill-primary" />
            <line x1="110" y1="70" x2="160" y2="70" />
            <text x="100" y="65" className="fill-foreground text-[12px] font-bold">{a}</text>
            <text x="132" y="64" className="fill-foreground text-[11px]">r</text>
          </>
        )}
        {type === "rectangle" && (
          <>
            <rect x="35" y="30" width="150" height="80" fill="hsl(var(--primary) / 0.08)" />
            <text x="22" y="28" className="fill-foreground text-[12px] font-bold">{a}</text>
            <text x="188" y="28" className="fill-foreground text-[12px] font-bold">{b}</text>
            <text x="188" y="120" className="fill-foreground text-[12px] font-bold">{c}</text>
            <text x="22" y="120" className="fill-foreground text-[12px] font-bold">{d}</text>
          </>
        )}
        {type === "angle" && (
          <>
            <line x1="40" y1="110" x2="180" y2="110" />
            <line x1="40" y1="110" x2="135" y2="30" />
            <path d="M 75 110 A 35 35 0 0 0 65 88" />
            <text x="26" y="122" className="fill-foreground text-[12px] font-bold">{b}</text>
            <text x="184" y="114" className="fill-foreground text-[12px] font-bold">{c}</text>
            <text x="138" y="26" className="fill-foreground text-[12px] font-bold">{a}</text>
          </>
        )}
      </svg>
    </div>
  );
}

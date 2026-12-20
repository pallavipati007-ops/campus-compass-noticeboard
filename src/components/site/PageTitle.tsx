import type { ReactNode } from "react";

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <section className="no-print relative overflow-hidden bg-gradient-royal text-royal-foreground">
      <div className="pattern-dots absolute inset-0" />
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 py-12 md:py-16">
        <h1 className="animate-rise font-display text-3xl font-bold md:text-5xl">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-royal-foreground/75">{sub}</p>}
        {children}
      </div>
    </section>
  );
}

export function SectionHead({ title, sub, light }: { title: string; sub?: string; light?: boolean }) {
  return (
    <div className="mb-8 text-center">
      <h2 className={`font-display text-3xl font-bold md:text-4xl ${light ? "text-royal-foreground" : "text-foreground"}`}>{title}</h2>
      <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-gradient-saffron" />
      {sub && <p className={`mx-auto mt-3 max-w-2xl ${light ? "text-royal-foreground/75" : "text-muted-foreground"}`}>{sub}</p>}
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed bg-card/60 p-10 text-center text-muted-foreground">{text}</div>;
}

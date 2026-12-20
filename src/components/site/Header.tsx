import { Link, useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, LogIn, Languages, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useSite } from "./useSite";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", k: "home" },
  { to: "/notices", k: "notices" },
  { to: "/gallery", k: "gallery" },
  { to: "/fees", k: "fees" },
  { to: "/repository", k: "repository" },
  { to: "/complaints", k: "complaints" },
] as const;

export function Header() {
  const { t, lang, setLang } = useLang();
  const { me, meLoading } = useSession();
  // The server never holds a school session, so the session area must stay empty
  // until the browser's own copy has been read; otherwise the header re-renders
  // mid-hydration and React rebuilds the whole page.
  const hydrated = useHydrated();
  const { c, logo } = useSite();
  const [open, setOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-royal-foreground/10 bg-gradient-royal text-royal-foreground shadow-royal">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:h-20">
        <Link to="/" className="flex min-w-0 items-center gap-3" onClick={() => setOpen(false)}>
          <img src={logo} alt={c("school_name")} className="h-11 w-11 shrink-0 rounded-full bg-card object-contain p-0.5 ring-2 ring-gold/70 md:h-14 md:w-14" />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-display text-base font-bold md:text-xl">{c("school_name")}</div>
            <div className="truncate text-xs text-gold md:text-sm">{c("school_place")}</div>
          </div>
        </Link>

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-lg px-3 py-2 text-sm font-medium text-royal-foreground/80 transition hover:bg-royal-foreground/10 hover:text-royal-foreground"
              activeProps={{ className: "bg-royal-foreground/10 text-gold" }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {t(n.k)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <Button variant="ghost"
            onClick={() => setLang(lang === "or" ? "en" : "or")}
            className="flex h-9 items-center gap-1.5 rounded-full border border-royal-foreground/25 px-3 text-xs font-semibold transition hover:bg-royal-foreground/10"
            aria-label="Switch language"
          >
            <Languages className="h-4 w-4 text-gold" />
            {lang === "or" ? "English" : "ଓଡ଼ିଆ"}
          </Button>
          {c("app_link") && (
            <a href={c("app_link")} target="_blank" rel="noreferrer" className="flex h-9 items-center gap-1.5 rounded-full border border-gold/60 px-3 text-xs font-semibold text-gold transition hover:bg-royal-foreground/10">
              <Smartphone className="h-4 w-4" /> <span className="hidden sm:inline">{lang === "or" ? "ଆପ୍ ଡାଉନଲୋଡ୍" : "Get App"}</span>
            </a>
          )}
          {!hydrated ? null : me ? (
            <Link to="/portal" className="flex items-center gap-2 rounded-full bg-royal-foreground/10 py-1 pl-1 pr-3 transition hover:bg-royal-foreground/20">
              {me.photo ? (
                <img src={me.photo} alt="" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-saffron text-sm font-bold">{me.name.slice(0, 1)}</span>
              )}
              <span className="hidden max-w-[9rem] truncate text-sm font-semibold sm:block">{me.name}</span>
            </Link>
          ) : meLoading ? null : (
            <Button asChild variant="saffron" size="sm" className="hidden sm:inline-flex">
              <Link to="/login">
                <LogIn /> {t("login")}
              </Link>
            </Button>
          )}
          <Button variant="ghost" size="icon" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-royal-foreground/10 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <div className={cn("overflow-hidden border-t border-royal-foreground/10 transition-[max-height] duration-300 lg:hidden", open ? "max-h-[28rem]" : "max-h-0 border-t-0")}>
        <nav className="mx-auto grid max-w-7xl grid-cols-2 gap-1 p-3">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-royal-foreground/10" activeProps={{ className: "bg-royal-foreground/10 text-gold" }} activeOptions={{ exact: n.to === "/" }}>
              {t(n.k)}
            </Link>
          ))}
          {hydrated && !me && !meLoading && (
            <Link to="/login" onClick={() => setOpen(false)} className="col-span-2 mt-1 rounded-lg bg-gradient-saffron px-3 py-2.5 text-center text-sm font-semibold">
              {t("login")}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

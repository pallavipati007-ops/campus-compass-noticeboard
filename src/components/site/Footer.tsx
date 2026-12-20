import { Link, useHydrated } from "@tanstack/react-router";
import { Phone, Mail, MapPin, Youtube, ShieldCheck } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useSite } from "./useSite";
import { useSession } from '@/lib/session';

export function Footer() {
  const { t } = useLang();
  const { c, logo } = useSite();
  const { me, meLoading } = useSession();
  // Keep the footer's sign-in area empty until the browser's own session copy
  // has been read, so the first client render matches the server's.
  const hydrated = useHydrated();
  const phone = c("contact_phone");
  const email = c("contact_email");
  const map = c("map_url");
  return (
    <footer className="no-print relative mt-20 overflow-hidden bg-gradient-royal text-royal-foreground">
      <div className="pattern-dots absolute inset-0 opacity-60" />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-14 w-14 rounded-full bg-card object-contain p-0.5" />
            <div>
              <div className="font-display text-lg font-bold">{c("school_name")}</div>
              <div className="text-sm text-gold">{c("motto")}</div>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm text-royal-foreground/70">{c("footer_about")}</p>
        </div>
        <div>
          <h3 className="font-display text-lg font-semibold text-gold">{t("contact")}</h3>
          <ul className="mt-4 space-y-3 text-sm text-royal-foreground/80">
            <li className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 text-gold" />
              {map ? <a href={map} target="_blank" rel="noreferrer" className="hover:text-gold">{c("school_address")}</a> : c("school_address")}
            </li>
            {phone && <li className="flex gap-2"><Phone className="h-4 w-4 text-gold" /><a href={`tel:${phone}`} className="hover:text-gold">{phone}</a></li>}
            {email && <li className="flex gap-2"><Mail className="h-4 w-4 text-gold" /><a href={`mailto:${email}`} className="hover:text-gold">{email}</a></li>}
            <li className="flex gap-2"><Youtube className="h-4 w-4 text-gold" /><a href={c("youtube_url")} target="_blank" rel="noreferrer" className="hover:text-gold">YouTube</a></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg font-semibold text-gold">Links</h3>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-royal-foreground/80">
            <Link to="/notices" className="hover:text-gold">{t("notices")}</Link>
            <Link to="/gallery" className="hover:text-gold">{t("gallery")}</Link>
            <Link to="/fees" className="hover:text-gold">{t("fees")}</Link>
            <Link to="/repository" className="hover:text-gold">{t("repository")}</Link>
            <Link to="/complaints" className="hover:text-gold">{t("complaints")}</Link>
            {hydrated && (me ? <Link to="/portal" className="break-words hover:text-gold">{me.name}</Link> : !meLoading && <Link to="/login" className="hover:text-gold">{t("login")}</Link>)}
            <Link to="/admin" className="flex items-center gap-1 hover:text-gold"><ShieldCheck className="h-3.5 w-3.5" />{t("admin")}</Link>
          </div>
        </div>
      </div>
      <div className="relative border-t border-royal-foreground/10 py-4 text-center text-xs text-royal-foreground/60">
        © {new Date().getFullYear()} {c("school_name")} · {t("poweredBy")}
      </div>
    </footer>
  );
}

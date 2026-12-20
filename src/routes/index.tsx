import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { GraduationCap, UserRound, Volume2, Youtube, Cake, Pin, ArrowRight, Sparkles, Trophy, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { homeQuery, shlokaQuery } from "@/lib/queries";
import { useLang } from "@/lib/i18n";
import { useSite } from "@/components/site/useSite";
import { SectionHead } from "@/components/site/PageTitle";
import { DynIcon } from "@/components/site/DynIcon";
import heroFallback from "@/assets/hero_assembly.jpg";
import g1 from "@/assets/gallery_success.jpg";
import g2 from "@/assets/gallery_classroom.jpg";
import g3 from "@/assets/gallery_culture.jpg";
import { useSession } from "@/lib/session";
import { CustomButtonSection } from "@/components/CustomButtonSection";
import { ShowcaseSlider } from "@/components/site/ShowcaseSlider";

const achFallback = [g1, g2, g3];

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  head: () => ({
    meta: [
      { title: "Saraswati Shishu Vidya Mandir, Sankhula — Official Website" },
      { name: "description", content: "Notices, gallery, fees, results and student portal of Saraswati Shishu Vidya Mandir, Sankhula, Bhadrak." },
      { property: "og:title", content: "Saraswati Shishu Vidya Mandir, Sankhula" },
      { property: "og:description", content: "Values, knowledge and character — Aruna to Class 10, Sankhula, Bhadrak." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "hi-IN";
  u.rate = 0.8;
  window.speechSynthesis.speak(u);
}

function Home() {
  const { me, meLoading } = useSession();
  const hydrated = useHydrated();
  const { data } = useSuspenseQuery(homeQuery);
  const shloka = useQuery(shlokaQuery);
  const { t, tx, lang } = useLang();
  const { c, img } = useSite();
  const leaders = data.teachers.filter((x) => x.is_leader);
  const staff = data.teachers.filter((x) => !x.is_leader);
  const yt = c("youtube_url");

  return (
    <div>
      {/* Banner */}
      <section className="relative isolate overflow-hidden text-royal-foreground">
        <img src={img("hero_image", heroFallback)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="bg-hero-overlay absolute inset-0 -z-10" />
        <div className="mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-center px-4 py-20">
          <span className="glass-dark inline-flex w-fit animate-rise items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold text-gold">
            <Sparkles className="h-4 w-4" /> {c("hero_badge")}
          </span>
          <h1 className="mt-6 max-w-3xl animate-rise font-display text-4xl font-extrabold leading-tight md:text-6xl">{c("hero_title")}</h1>
          <p className="mt-5 max-w-2xl animate-rise text-lg text-royal-foreground/85">{c("hero_subtitle")}</p>
          <p className="mt-3 font-sanskrit text-xl text-gold">{c("motto")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {!hydrated ? null : me ? (
              <Button asChild variant="saffron" size="lg">
                <Link to="/portal">
                  <UserRound /> {me.name}
                </Link>
              </Button>
            ) : !meLoading && (
              <>
                <Button asChild variant="saffron" size="lg">
                  <Link to="/login" search={{ as: "student" }}>
                    <GraduationCap /> {c("student_btn")}
                  </Link>
                </Button>
                <Button asChild variant="glass" size="lg">
                  <Link to="/login" search={{ as: "teacher" }}>
                    <UserRound /> {c("teacher_btn")}
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Dynamic Custom Event / Exam Buttons */}
      <CustomButtonSection placement="home" />

      {/* Stats */}
      {data.stats.length > 0 && (
        <section className="relative z-10 mx-auto -mt-14 max-w-6xl px-4">
          <div className="grid grid-cols-2 gap-3 rounded-3xl bg-card p-4 shadow-card md:grid-cols-4 md:p-6">
            {data.stats.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-2xl p-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-saffron text-primary-foreground">
                  <DynIcon name={s.icon} className="h-6 w-6" />
                </span>
                <div>
                  <div className="font-display text-2xl font-bold text-foreground">{s.value}</div>
                  <div className="text-sm text-muted-foreground">{tx(s.label_or, s.label_en)}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Daily Shloka */}
      <section className="mx-auto mt-16 max-w-4xl px-4">
        <div className="relative overflow-hidden rounded-3xl border border-gold/40 bg-card p-8 text-center shadow-card">
          <div className="text-sm font-semibold uppercase tracking-widest text-primary">{t("dailyShloka")}</div>
          {shloka.data ? (
            <>
              <p className="mt-4 whitespace-pre-line font-sanskrit text-2xl leading-relaxed text-foreground md:text-3xl">{shloka.data.sanskrit}</p>
              <p className="mt-2 text-sm italic text-muted-foreground">{shloka.data.transliteration}</p>
              <p className="mt-4 text-foreground">
                <b>{t("meaning")}:</b> {lang === "or" ? shloka.data.odia_meaning : shloka.data.english_meaning}
              </p>
              <div className="mt-4 flex items-center justify-center gap-3 text-xs text-muted-foreground">
                <span>— {shloka.data.source}</span>
                <Button size="sm" variant="outline" onClick={() => speak(shloka.data!.sanskrit)}>
                  <Volume2 /> {t("listen")}
                </Button>
              </div>
            </>
          ) : (
            <p className="mt-6 animate-pulse text-muted-foreground">{t("loading")}</p>
          )}
        </div>
      </section>

      {/* Overview */}
      <section className="mx-auto mt-20 grid max-w-7xl items-center gap-10 px-4 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl shadow-card">
          <img src={img("overview_image", heroFallback)} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
        </div>
        <div>
          <span className="text-sm font-semibold uppercase tracking-widest text-primary">{c("established")}</span>
          <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">{c("overview_title")}</h2>
          <div className="mt-3 h-1 w-20 rounded-full bg-gradient-saffron" />
          <p className="mt-5 whitespace-pre-line leading-relaxed text-muted-foreground">{c("overview_body")}</p>
        </div>
      </section>

      {/* Highlight boxes */}
      {data.boxes.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4">
          <SectionHead title={c("highlights_title")} sub={c("highlights_sub")} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.boxes.map((b) => (
              <div key={b.id} className="group overflow-hidden rounded-3xl border bg-card shadow-card transition hover:-translate-y-1">
                {b.image_url_signed ? (
                  <img src={b.image_url_signed} alt="" className="aspect-video w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-20 items-center px-6 pt-6">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-royal text-gold">
                      <DynIcon name={b.icon} className="h-6 w-6" />
                    </span>
                  </div>
                )}
                <div className="p-6">
                  <h3 className="font-display text-xl font-bold">{tx(b.title_or, b.title_en)}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{tx(b.body_or, b.body_en)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

            {/* Principal + Secretary messages - Royal Gold Heritage Frame */}
      <section className="mx-auto mt-20 max-w-6xl px-4">
        <div className="mb-10 text-center">
          <span className="rounded-full bg-amber-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-900 shadow-sm">
            ଅଧ୍ୟକ୍ଷ ଓ ସମ୍ପାଦକଙ୍କ ବାର୍ତ୍ତା · Leadership Voice
          </span>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-foreground md:text-4xl">
            ପ୍ରେରଣା ଓ ମାର୍ଗଦର୍ଶନ
          </h2>
          <div className="mx-auto mt-2 h-1 w-20 rounded-full bg-gradient-to-r from-amber-500 to-orange-500" />
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {(["principal", "secretary"] as const).map((k) => (
            <div key={k} className="relative overflow-hidden rounded-[2.2rem] border-4 border-amber-400/80 bg-gradient-to-br from-amber-500 via-orange-600 to-amber-700 p-1.5 shadow-2xl transition duration-300 hover:shadow-amber-500/20">
              <div className="flex h-full flex-col items-center rounded-[2rem] bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-8 text-center text-white">
                {/* Royal Badge Frame */}
                <div className="relative mb-4 rounded-full border-4 border-amber-300/90 p-2 shadow-[0_0_25px_rgba(251,191,36,0.35)]">
                  <div className="rounded-full border-2 border-amber-500/60 p-1">
                    {img(`${k}_photo`, "") ? (
                      <img src={img(`${k}_photo`, "")} alt={c(`${k}_name`)} className="h-44 w-44 rounded-full object-cover shadow-inner" />
                    ) : (
                      <div className="flex h-44 w-44 items-center justify-center rounded-full bg-amber-950/40">
                        <UserRound className="h-20 w-20 text-amber-300" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="inline-block rounded-full bg-amber-400/10 px-4 py-1 border border-amber-400/30 text-xs font-semibold text-amber-300">
                  {k === "principal" ? "ପ୍ରଧାନ ଆଚାର୍ଯ୍ୟ (Headmaster)" : "ସମ୍ପାଦକ (Secretary / Admin)"}
                </div>

                <h3 className="mt-4 font-display text-2xl font-bold text-amber-200">{c(`${k}_title`)}</h3>
                <div className="mx-auto my-3 h-0.5 w-20 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-200/90 italic">
                  “{c(`${k}_message`)}”
                </p>
                <div className="mt-6 rounded-xl border border-amber-500/30 bg-white/5 px-5 py-2.5">
                  <p className="font-display text-lg font-bold text-amber-300">— {c(`${k}_name`)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>


      {/* Saphalata - Horizontal Touch Slider */}
      <section className="mx-auto mt-20 max-w-7xl px-4">
        <SectionHead title={c("achievements_title")} sub={c("achievements_sub")} />
        <ShowcaseSlider label={c("achievements_title")}>
          {[1, 2, 3, 4, 5, 6]
            .filter((n) => c(`ach${n}_name`))
            .map((n) => (
              <div key={n} className="overflow-hidden rounded-3xl border border-gold/50 bg-card text-center shadow-card transition hover:-translate-y-1">
                <img src={img(`ach${n}_photo`, achFallback[(n - 1) % 3]!)} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
                <div className="p-4">
                  <Trophy className="mx-auto h-6 w-6 text-primary" />
                  <div className="mt-2 font-display text-lg font-bold">{c(`ach${n}_name`)}</div>
                  <div className="text-sm text-muted-foreground">{c(`ach${n}_detail`)}</div>
                </div>
              </div>
            ))}
        </ShowcaseSlider>
      </section>

      {/* Notices + birthdays */}
      <section className="mx-auto mt-20 grid max-w-7xl gap-6 px-4 lg:grid-cols-3">
        <div className="rounded-3xl border bg-card p-6 shadow-card lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">{t("notices")}</h2>
            <Link to="/notices" className="flex items-center gap-1 text-sm font-semibold text-primary">
              {t("viewAll")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="mt-4 divide-y">
            {data.notices.length === 0 && <li className="py-6 text-muted-foreground">{t("noData")}</li>}
            {data.notices.map((n) => (
              <li key={n.id} className="py-4">
                <div className="flex items-start gap-2">
                  {n.is_pinned && <Pin className="mt-1 h-4 w-4 shrink-0 text-primary" />}
                  <div>
                    <div className="font-semibold">{tx(n.title_or, n.title_en)}</div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{n.body}</p>
                    <div className="mt-1 text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString("en-IN")}</div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-gold/40 bg-card p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Cake className="h-6 w-6 text-primary" /> {t("birthdays")}
          </h2>
          {data.birthdays.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("noData")}</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">{c("dob_message")}</p>
              <ul className="mt-4 space-y-3">
                {data.birthdays.map((b, i) => (
                  <li key={i} className="flex items-center gap-3">
                    {b["photo_url_signed"] ? (
                      <img src={b["photo_url_signed"]} alt="" className="h-11 w-11 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-saffron font-bold text-primary-foreground">
                        {b.name.slice(0, 1)}
                      </span>
                    )}
                    <div>
                      <div className="font-semibold">{b.name}</div>
                      <div className="text-xs text-muted-foreground">{b.class_name}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      {/* Teachers */}
      {data.teachers.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4">
          <SectionHead title={c("teachers_title")} />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[...leaders, ...staff].map((p) => (
              <div key={p.id} className={`rounded-3xl border bg-card p-5 text-center shadow-card ${p.is_leader ? "border-gold/60" : ""}`}>
                {p["photo_url_signed"] ? (
                  <img src={p["photo_url_signed"]} alt={p.name} className="mx-auto h-24 w-24 rounded-full object-cover" loading="lazy" />
                ) : (
                  <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-royal font-display text-3xl text-gold">
                    {p.name.slice(0, 1)}
                  </span>
                )}
                <div className="mt-3 font-semibold">{p.name}</div>
                <div className="text-xs text-primary">{p.designation}</div>
                {p.subject && <div className="text-xs text-muted-foreground">{p.subject}</div>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Photo Gallery - Horizontal Touch Slider */}
      <section className="mx-auto mt-20 max-w-7xl px-4">
        <SectionHead title={c("gallery_title")} />
        <ShowcaseSlider label={c("gallery_title")}>
          {data.gallery.length > 0
            ? data.gallery.map((g) => (
                <div key={g.id} className="overflow-hidden rounded-2xl shadow-card">
                  <img src={g["image_url_signed"] ?? ""} alt={g.caption} className="aspect-square w-full rounded-2xl object-cover" loading="lazy" />
                  {g.caption && <div className="p-2 text-center text-xs text-muted-foreground truncate">{g.caption}</div>}
                </div>
              ))
            : [heroFallback, ...achFallback].map((src, i) => (
                <div key={i} className="overflow-hidden rounded-2xl shadow-card">
                  <img src={src} alt="" className="aspect-square w-full rounded-2xl object-cover" loading="lazy" />
                </div>
              ))}
        </ShowcaseSlider>
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link to="/gallery">{t("viewAll")}</Link>
          </Button>
        </div>
      </section>
      


      {/* YouTube channel banner */}
      {yt && (
        <section className="mx-auto mt-20 max-w-5xl px-4">
          <a
            href={yt}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-center gap-6 overflow-hidden rounded-3xl bg-card p-6 shadow-card transition hover:-translate-y-1 md:flex-row"
          >
            {img("youtube_image", "") ? (
              <img src={img("youtube_image", "")} alt="" className="aspect-video w-full rounded-2xl object-cover md:w-80" />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-destructive text-destructive-foreground">
                <Youtube className="h-12 w-12" />
              </span>
            )}
            <div>
              <h2 className="font-display text-2xl font-bold">{c("youtube_title")}</h2>
              <p className="mt-2 text-muted-foreground">{c("youtube_sub")}</p>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground">
                <Youtube className="h-4 w-4" /> {t("subscribe")}
              </span>
            </div>
          </a>
        </section> )}
              {yt && (
          <section className="mt-12 overflow-hidden rounded-3xl bg-card p-6 shadow-card">
            <a
              href={yt}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center gap-6 overflow-hidden rounded-3xl bg-card p-6 shadow-card transition hover:-translate-y-1 md:flex-row"
            >
              {img("youtube_image", "") ? (
                <img src={img("youtube_image", "")} alt="" className="aspect-video w-full rounded-2xl object-cover md:w-80" />
              ) : (
                <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-destructive text-destructive-foreground">
                  <Youtube className="h-12 w-12" />
                </span>
              )}
              <div>
                <h2 className="font-display text-2xl font-bold">{c("youtube_title")}</h2>
                <p className="mt-2 text-muted-foreground">{c("youtube_sub")}</p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground">
                  <Youtube className="h-4 w-4" /> {t("subscribe")}
                </span>
              </div>
            </a>
          </section>
        )}

        {/* SSVM Sankhula Official Google Map Location */}
        <section className="mt-12 overflow-hidden rounded-3xl border bg-card p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <MapPin className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h2>
                <p className="text-xs text-muted-foreground">ଧିଆଭୁଇଁପୁର, ଶଙ୍ଖୁଳା, ଭଦ୍ରକ, ଓଡ଼ିଶା – ୭୫୬୧୨୧</p>
              </div>
            </div>
            <a
              href="https://maps.google.com/?q=Shree+Saraswati+Shishu+Vidya+Mandir+Sankhula+Bhadrak"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
            >
              ମ୍ୟାପ୍‌ରେ ଖୋଲନ୍ତୁ ↗
            </a>
          </div>
          <iframe
            title="SSVM Sankhula Google Map"
            src="https://maps.google.com/maps?q=Shree%20Saraswati%20Shishu%20Vidya%20Mandir%20Sankhula%20Bhadrak&t=&z=15&ie=UTF8&iwloc=&output=embed"
            className="h-64 sm:h-80 w-full rounded-2xl border-0"
            loading="lazy"
            allowFullScreen
          />
        </section>
    </div>
  );
}
            

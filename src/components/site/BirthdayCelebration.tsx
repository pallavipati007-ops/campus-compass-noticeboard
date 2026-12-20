
import { useEffect, useState } from "react";
import { Sparkles, Heart, Cake, PartyPopper, X } from "lucide-react";
import { useSession } from "@/lib/session";
import { playBirthdaySound } from "@/lib/sound";
import { Button } from "@/components/ui/button";

export function BirthdayCelebration() {
  const { me } = useSession();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!me || !me.dob) return;
    try {
      const today = new Date();
      const todayStr = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const dobStr = me.dob.slice(5); // YYYY-MM-DD -> MM-DD

      const sessionKey = `ssvm_bday_seen_${me.id || me.name}_${today.getFullYear()}`;
      const alreadySeen = sessionStorage.getItem(sessionKey);

      if (dobStr === todayStr && !alreadySeen) {
        setShow(true);
        sessionStorage.setItem(sessionKey, "true");
        setTimeout(() => {
          playBirthdaySound();
        }, 600);
      }
    } catch {
      // ignore
    }
  }, [me]);

  if (!show || !me) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in duration-300">
      {/* Floating balloons background animation */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { color: "bg-red-500", left: "10%", delay: "0s" },
          { color: "bg-amber-400", left: "25%", delay: "1.5s" },
          { color: "bg-blue-500", left: "45%", delay: "0.8s" },
          { color: "bg-emerald-500", left: "65%", delay: "2s" },
          { color: "bg-purple-500", left: "85%", delay: "1.2s" },
        ].map((b, i) => (
          <div
            key={i}
            style={{ left: b.left, animationDelay: b.delay }}
            className={`absolute -bottom-16 h-12 w-10 ${b.color} rounded-full opacity-80 shadow-lg animate-bounce`}
          />
        ))}
      </div>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-amber-50 via-white to-orange-50 p-6 text-center shadow-2xl dark:from-zinc-900 dark:to-zinc-950">
        <button
          onClick={() => setShow(false)}
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-rose-400 shadow-md">
          <Cake className="h-10 w-10 text-white animate-pulse" />
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-rose-600 dark:text-rose-400 font-semibold">
          <PartyPopper className="h-5 w-5 animate-bounce" />
          <span>ଜନ୍ମଦିନର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା!</span>
          <PartyPopper className="h-5 w-5 animate-bounce" />
        </div>

        <h2 className="mt-2 font-display text-2xl font-extrabold text-foreground">
          ସ୍ନେହର {me.name}
        </h2>

        {me.className ? (
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {me.className}
          </p>
        ) : null}

        <p className="mt-4 text-sm leading-relaxed text-foreground/80">
          ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା ପରିବାର ତରଫରୁ ତୁମର ଜନ୍ମଦିନ ଅବସରରେ
          ଉଜ୍ଜ୍ୱଳ ଭବିଷ୍ୟତ, ଉତ୍ତମ ସ୍ୱାସ୍ଥ୍ୟ ଏବଂ ଦୀର୍ଘାୟୁ କାମନା କରୁଛୁ! ମାତା ସରସ୍ୱତୀଙ୍କ ଆଶୀର୍ବାଦ
          ସର୍ବଦା ତୁମ ସହିତ ରହୁ।
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            onClick={() => setShow(false)}
            className="rounded-full bg-gradient-to-r from-amber-500 to-rose-500 font-bold text-white shadow-md hover:opacity-95"
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            ଧନ୍ୟବାଦ (Thank You)
          </Button>
        </div>

        <div className="mt-4 text-[11px] text-muted-foreground">
          ✨ SSVM Sankhula Special Birthday Wish ✨
        </div>
      </div>
    </div>
  );
}

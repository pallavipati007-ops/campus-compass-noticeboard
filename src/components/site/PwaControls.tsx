import { useEffect, useState } from "react";
import { Bell, Download, WifiOff, Smartphone, Share2, CheckCircle2, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { registerSchoolPwa } from "@/lib/pwa";
import { subscribeUserToPush } from "@/lib/push";
import { getVapidPublicKey, savePushSubscription } from "@/lib/notifications.functions";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function PwaControls() {
  const { me, token, offline } = useSession();
  const { lang } = useLang();
  const saveSub = useServerFn(savePushSubscription);
  const fetchVapid = useServerFn(getVapidPublicKey);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [help, setHelp] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const [dismiss, setDismiss] = useState(false);
  const [hideBar, setHideBar] = useState(true);

  const L = (or: string, en: string) => (lang === "or" ? or : en);

  useEffect(() => {
    void registerSchoolPwa().catch(() => {});
    const isStandalone =
      matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setStandalone(isStandalone);
    setHideBar(localStorage.getItem("ssvm_hide_install_bar") === "1");

    if ("Notification" in window) setPermission(Notification.permission);

    const prompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const installed = () => {
      setInstall(null);
      setStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  useEffect(() => {
    if (!me || !token || offline || permission !== "granted") return;
    void fetchVapid()
      .then((res) => (res.publicKey ? subscribeUserToPush(res.publicKey) : null))
      .then((sub) => (sub ? saveSub({ data: { token, subscription: sub } }) : null))
      .catch(() => {});
  }, [me, token, offline, permission, fetchVapid, saveSub]);

  const handleInstallClick = async () => {
    if (install) {
      await install.prompt();
      const result = await install.userChoice;
      if (result.outcome === "accepted") setInstall(null);
    } else {
      setHelp(true);
    }
  };

  const handleAllowPush = async () => {
    try {
      const res = await Notification.requestPermission();
      setPermission(res);
      if (res === "granted" && token) {
        const { publicKey } = await fetchVapid();
        if (publicKey) {
          const sub = await subscribeUserToPush(publicKey);
          if (sub) await saveSub({ data: { token, subscription: sub } });
        }
      }
      setDismiss(true);
    } catch {
      setDismiss(true);
    }
  };

  return (
    <>
      {!standalone && !hideBar && (
        <div className="no-print border-b bg-background/95">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-1.5">
            <div className="flex items-center gap-2 text-foreground text-xs sm:text-sm font-semibold">
              <Smartphone className="h-4 w-4 text-primary shrink-0" />
              <span className="truncate">{L("ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର ଆପ୍", "SSVM Sankhula School App")}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button size="sm" onClick={handleInstallClick} className="h-8 gap-1.5 text-xs font-bold">
                <Download className="h-3.5 w-3.5" />
                {L("ଇନ୍‌ଷ୍ଟଲ୍", "Install")}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                aria-label={L("ବନ୍ଦ କରନ୍ତୁ", "Close")}
                onClick={() => {
                  setHideBar(true);
                  localStorage.setItem("ssvm_hide_install_bar", "1");
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {offline && (
        <div role="status" className="no-print flex items-center justify-center gap-2 bg-amber-500/20 px-4 py-2 text-sm text-amber-800 font-semibold">
          <WifiOff className="h-4 w-4" />
          {L(
            "ଆପଣ ଅଫଲାଇନ୍ ଅଛନ୍ତି — ସଞ୍ଚିତ ତଥ୍ୟ ଦେଖୁଛନ୍ତି; ପେମେଣ୍ଟ୍ ଓ ପରୀକ୍ଷା ପାଇଁ ଇଣ୍ଟରନେଟ୍ ଦରକାର।",
            "Offline — viewing saved data. Internet required for payments and exams.",
          )}
        </div>
      )}

      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="no-print max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <Smartphone className="h-5 w-5 text-primary" />
              {L("ଆପ୍ ଇନ୍‌ଷ୍ଟଲ୍ କରିବାର ସହଜ ଉପାୟ", "How to install School App")}
            </DialogTitle>
            <DialogDescription>
              {L(
                "ପ୍ଲେ-ଷ୍ଟୋର୍ ବିନା ସିଧାସଳଖ ଆପଣଙ୍କ ଫୋନ୍ ହୋମ୍ ସ୍କ୍ରିନ୍‌ରେ ସେଭ୍ କରନ୍ତୁ:",
                "Install directly to your home screen without the Play Store:",
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2 text-sm">
            <div className="rounded-xl border bg-card p-3 space-y-2">
              <p className="font-bold text-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Android (Chrome):
              </p>
              <p className="text-muted-foreground text-xs leading-relaxed">
                {lang === "or" ? (
                  <>
                    ୧. ବ୍ରାଉଜର୍‌ର ଉପର ଡାହାଣ ପାର୍ଶ୍ୱରେ ଥିବା <strong>ତିନୋଟି ବିନ୍ଦୁ (⋮)</strong> କ୍ଲିକ୍ କରନ୍ତୁ।
                    <br />
                    ୨. <strong>“Install app”</strong> କିମ୍ବା <strong>“Add to Home screen”</strong> ବାଛନ୍ତୁ।
                  </>
                ) : (
                  <>
                    1. Tap the <strong>three dots (⋮)</strong> at the top right of Chrome.
                    <br />
                    2. Choose <strong>“Install app”</strong> or <strong>“Add to Home screen”</strong>.
                  </>
                )}
              </p>
            </div>
            <div className="rounded-xl border bg-card p-3 space-y-2">
              <p className="font-bold text-foreground flex items-center gap-1.5">
                <Share2 className="h-4 w-4 text-blue-600" /> iPhone / iPad (Safari):
              </p>
              <p className="text-muted-foreground text-xs leading-relaxed">
                {lang === "or" ? (
                  <>
                    ୧. ତଳେ ଥିବା <strong>Share ବଟନ୍ (<Share2 className="inline h-3 w-3" />)</strong> କ୍ଲିକ୍ କରନ୍ତୁ।
                    <br />
                    ୨. ତଳକୁ ସ୍କ୍ରୋଲ୍ କରି <strong>“Add to Home Screen”</strong> ରେ କ୍ଲିକ୍ କରନ୍ତୁ।
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share button (<Share2 className="inline h-3 w-3" />)</strong> at the bottom of Safari.
                    <br />
                    2. Scroll down and tap <strong>“Add to Home Screen”</strong>.
                  </>
                )}
              </p>
            </div>
          </div>
          <Button onClick={() => setHelp(false)} className="w-full">
            {L("ଠିକ୍ ଅଛି", "Got it")}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(me && permission === "default" && !dismiss)} onOpenChange={(open) => !open && setDismiss(true)}>
        <DialogContent className="no-print max-w-sm">
          <DialogHeader>
            <Bell className="h-8 w-8 text-primary" />
            <DialogTitle>{L("ସ୍କୁଲ୍ ସୂଚନା ଓ ନୋଟିସ୍", "School notifications")}</DialogTitle>
            <DialogDescription>
              {me?.name} —{" "}
              {L(
                "ପରୀକ୍ଷା, ଫଳାଫଳ, ଛୁଟି, ଫି ରିମାଇଣ୍ଡର୍ ଓ ଅଭିଯୋଗ ଉତ୍ତର ଫୋନ୍‌ରେ ପାଇବା ପାଇଁ ଅନୁମତି ଦିଅନ୍ତୁ।",
                "Allow notifications for exams, results, fee reminders, and complaint replies.",
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 pt-2">
            <Button className="flex-1" onClick={handleAllowPush}>
              {L("ଅନୁମତି ଦିଅନ୍ତୁ", "Allow")}
            </Button>
            <Button variant="ghost" onClick={() => setDismiss(true)}>
              {L("ପରେ", "Later")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Bell, Download, WifiOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useLang } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { registerSchoolPwa } from '@/lib/pwa';
import { useSite } from './useSite';
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export function PwaControls() {
  const { me, offline } = useSession(); const { lang } = useLang(); const { c } = useSite();
  const [install, setInstall] = useState<InstallEvent | null>(null); const [standalone, setStandalone] = useState(true);
  const [help, setHelp] = useState(false); const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('unsupported');
  const [dismiss, setDismiss] = useState(false);
  const L = (or: string, en: string) => lang === 'or' ? or : en;
  useEffect(() => {
    void registerSchoolPwa().catch(() => {});
    setStandalone(matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    if ('Notification' in window) setPermission(Notification.permission);
    const prompt = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    const installed = () => { setInstall(null); setStandalone(true); };
    window.addEventListener('beforeinstallprompt', prompt); window.addEventListener('appinstalled', installed);
    return () => { window.removeEventListener('beforeinstallprompt', prompt); window.removeEventListener('appinstalled', installed); };
  }, []);
  return <>
    {!standalone && <div className="no-print border-b bg-secondary text-secondary-foreground"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2"><span className="text-sm font-semibold">{L('ସ୍କୁଲ୍ ଆପ୍', 'School app')}</span><Button size="sm" variant="outline" onClick={async () => { if (install) { await install.prompt(); const result = await install.userChoice; if (result.outcome === 'accepted') setInstall(null); } else if (c('app_link')) { window.open(c('app_link'), '_blank', 'noopener,noreferrer'); } else setHelp(v => !v); }}><Download />{L('ଇନ୍‌ଷ୍ଟଲ୍ କରନ୍ତୁ', 'Install app')}</Button>{help && <p className="w-full text-sm">{L('Android: ବ୍ରାଉଜର୍ ମେନୁରୁ “Install app / Add to Home screen”; iPhone: Safari → Share → Add to Home Screen।', 'Android: browser menu → Install app / Add to Home screen. iPhone: Safari → Share → Add to Home Screen.')}</p>}</div></div>}
    {offline && <div role="status" className="no-print flex items-center justify-center gap-2 bg-accent px-4 py-2 text-sm text-accent-foreground"><WifiOff className="h-4 w-4" />{L('ଅଫ୍‌ଲାଇନ୍ — ସଞ୍ଚିତ ତଥ୍ୟ ଦେଖୁଛନ୍ତି; ପେମେଣ୍ଟ୍ ଓ ପରୀକ୍ଷା ପାଇଁ ଇଣ୍ଟରନେଟ୍ ଦରକାର।', 'Offline — viewing saved data. Payments and exams need internet.')}</div>}
    <Dialog open={Boolean(me && permission === 'default' && !dismiss)} onOpenChange={open => { if (!open) setDismiss(true); }}>
      <DialogContent className="no-print max-w-sm">
        <Bell className="h-8 w-8 text-primary" />
        <DialogTitle>{L('ସ୍କୁଲ୍ ସୂଚନା', 'School notifications')}</DialogTitle>
        <DialogDescription>{me?.name} — {L('ସ୍କୁଲ୍‌ର ସୂଚନା ପାଇବାକୁ ଅନୁମତି ଦିଅନ୍ତୁ।', 'Allow notifications from your school.')}</DialogDescription>
        <Button onClick={async () => { try { setPermission(await Notification.requestPermission()); } catch { setDismiss(true); } }}>{L('ଅନୁମତି ଦିଅନ୍ତୁ', 'Allow notifications')}</Button>
        <Button variant="ghost" onClick={() => setDismiss(true)}>{L('ପରେ', 'Not now')}</Button>
      </DialogContent>
    </Dialog>
    {me && permission === 'denied' && <div role="status" className="no-print border-b bg-muted px-4 py-2 text-center text-sm">{L('ସୂଚନା ବନ୍ଦ ଅଛି — ବ୍ରାଉଜର୍‌ର Site settingsରେ ଅନୁମତି ବଦଳାନ୍ତୁ।', 'Notifications are blocked. Change permission in your browser site settings.')}</div>}
  </>;
}

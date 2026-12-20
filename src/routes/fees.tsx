import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";

import { useSession } from '@/lib/session';
import { PaymentPanel } from '@/components/portal/PaymentPanel';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';
export const Route = createFileRoute("/fees")({
  head: () => ({
    meta: [
      { title: "Fees — Saraswati Shishu Vidya Mandir, Sankhula" },
      { name: "description", content: "Fees page of Saraswati Shishu Vidya Mandir, Sankhula (Bhadrak)." },
      { property: "og:title", content: "Fees — SSVM Sankhula" },
      { property: "og:description", content: "Fees page of Saraswati Shishu Vidya Mandir, Sankhula." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FeesPage,
});

function FeesPage() {
  const { ready, meLoading, me, token } = useSession();
  // Wait for the browser's own session copy before swapping the placeholder for
  // the fee panel, so the first client render matches the server's.
  const hydrated = useHydrated();
  const { lang } = useLang();
  if (!hydrated || !ready || meLoading) return <div className="min-h-[60vh]" />;
  return <div className="mx-auto max-w-5xl px-4 py-8">
    <h1 className="mb-6 font-display text-3xl font-bold">{lang === 'or' ? 'ସ୍କୁଲ୍ ଫି' : 'School Fees'}</h1>
    {me?.role === 'student' && token ? <PaymentPanel token={token} /> : <Button asChild><Link to="/login" search={{ as: 'student' }}>{lang === 'or' ? 'ଛାତ୍ର ଲଗଇନ୍' : 'Student login'}</Link></Button>}
  </div>;
}

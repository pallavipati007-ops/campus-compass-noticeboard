import { useEffect } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useSession } from '@/lib/session';
import { useLang } from '@/lib/i18n';
import { paymentDrafts, removePaymentDraft } from '@/lib/payment-queue';
import { compressImage } from '@/lib/files';
import { submitPayment, analyzePayment } from '@/lib/student.functions';

export function PaymentSync() {
  const { me, token, offline } = useSession();
  const { lang } = useLang();
  const send = useServerFn(submitPayment);
  const analyze = useServerFn(analyzePayment);
  const qc = useQueryClient();
  useEffect(() => {
    if (offline || me?.role !== 'student' || !me.id || !token) return;
    const profileId = me.id;
    let stopped = false;
    let sending = false;
    const sync = async () => {
      if (stopped || sending || !navigator.onLine) return;
      sending = true;
      try {
        for (const draft of await paymentDrafts(profileId)) {
          if (stopped) break;
          const image = await compressImage(draft.file);
          if (stopped) break;
          const result = await send({ data: { token, submissionId: draft.id, ...image, amount: draft.amount, month: draft.month } });
          await removePaymentDraft(draft.id);
          void qc.invalidateQueries({ queryKey: ['my-fees'] });
          toast.success(lang === 'or' ? 'ଆପଣଙ୍କ ସ୍କ୍ରିନ୍‌ସଟ୍ ଆଡମିନ୍‌ଙ୍କୁ ପଠାଗଲା; ଅନୁମୋଦନ ଅପେକ୍ଷାରେ।' : 'Your screenshot has been sent to Admin for approval.');
          // OCR must never delay saving the screenshot or the permanent payment record.
          if (!result.duplicate) void analyze({ data: { token, id: result.id } }).catch(() => {});
        }
      } catch { /* Draft remains private on this phone and retries on reconnect/reopen. */ }
      finally { sending = false; }
    };
    void sync();
    const timer = window.setInterval(() => void sync(), 15_000);
    const wake = () => void sync();
    window.addEventListener('online', wake);
    window.addEventListener('ssvm-payment-queue', wake);
    return () => { stopped = true; clearInterval(timer); window.removeEventListener('online', wake); window.removeEventListener('ssvm-payment-queue', wake); };
  }, [me?.id, me?.role, token, offline, send, analyze, qc, lang]);
  return null;
}
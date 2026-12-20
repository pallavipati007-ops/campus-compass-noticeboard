import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import { FileText, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getFeeInfo } from '@/lib/public.functions';
import { myFees } from '@/lib/student.functions';
import { errMsg } from '@/lib/files';
import { useLang } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { paymentDrafts, savePaymentDraft, removePaymentDraft, type PaymentDraft } from '@/lib/payment-queue';
import { upiLink } from '@/lib/fees';
import { FeeReceipt, type ApprovedReceipt } from './FeeReceipt';

type FeeData = Awaited<ReturnType<typeof myFees>>;
export function PaymentPanel({ token }: { token: string }) {
  const { lang } = useLang();
  const { me, offline } = useSession();
  const L = (or: string, en: string) => lang === 'or' ? or : en;
  const qc = useQueryClient();
  const fees = useQuery({ queryKey: ['my-fees', token], queryFn: () => myFees({ data: { token } }), enabled: !offline, refetchInterval: offline ? false : 15_000 });
  const info = useQuery({ queryKey: ['fee-info'], queryFn: () => getFeeInfo(), enabled: !offline });
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState('');
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState('');
  const [drafts, setDrafts] = useState<PaymentDraft[]>([]);
  const [receipt, setReceipt] = useState<ApprovedReceipt | null>(null);
  const [saved, setSaved] = useState<FeeData | null>(null);
  const key = me?.id ? `ssvm-fees-v1:${me.id}` : null;
  useEffect(() => {
    setSaved(null);
    if (!key) return;
    try { const value = localStorage.getItem(key); if (value) setSaved(JSON.parse(value) as FeeData); } catch { /* Online read remains authoritative. */ }
  }, [key]);
  useEffect(() => {
    if (key && fees.data) {
      setSaved(fees.data);
      try { localStorage.setItem(key, JSON.stringify(fees.data)); } catch { /* Storage can be full. */ }
    }
  }, [key, fees.data]);
  useEffect(() => {
    const id = me?.id;
    if (!id) return;
    let active = true;
    const refresh = () => void paymentDrafts(id).then(rows => { if (active) setDrafts(rows); }).catch(() => {});
    refresh(); window.addEventListener('ssvm-payment-queue', refresh);
    return () => { active = false; window.removeEventListener('ssvm-payment-queue', refresh); };
  }, [me?.id]);
  const upi = info.data ? upiLink(info.data.upiId, info.data.upiName, Number(amount), month) : '';
  useEffect(() => {
    let active = true;
    if (upi) void QRCode.toDataURL(upi, { width: 240 }).then(url => { if (active) setQr(url); }).catch(() => {});
    return () => { active = false; };
  }, [upi]);
  const data = offline ? saved : fees.data;
  if (!offline && fees.isPending) return <p role="status">{L('ଫି ତଥ୍ୟ ଆସୁଛି…', 'Loading fees…')}</p>;
  if (!offline && (fees.error || info.error)) return <p role="alert">{L('ଫି ତଥ୍ୟ ଆସିପାରିଲା ନାହିଁ।', 'Could not load fees.')} <Button onClick={() => { void fees.refetch(); void info.refetch(); }}>{L('ପୁଣି ଚେଷ୍ଟା', 'Retry')}</Button></p>;
  const labels: Record<string, string> = { monthly: L('ମାସିକ ଫି', 'Monthly fee'), base: L('ମୋଟ ଫି', 'Total accrued'), lateFee: L('ବିଳମ୍ବ ଫି', 'Late fee'), paidTotal: L('ଦିଆଯାଇଛି', 'Paid'), balance: L('ବଳକା', 'Balance') };
  return <div className="space-y-8">
    <h2 className="text-xl font-bold">{data?.student.name || me?.name} · {data?.student.className || me?.className}</h2>
    <div className="grid gap-4 sm:grid-cols-3">{Object.entries(labels).map(([key, label]) => <div key={key} className="rounded-lg border bg-card p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-bold">₹{Number(data?.dues[key as keyof typeof data.dues] ?? 0).toLocaleString('en-IN')}</p></div>)}</div>
    {!offline && <div className="grid gap-8 md:grid-cols-2">
      <div>{qr && <img src={qr} alt="School UPI payment QR code" className="h-60 w-60" />}<p className="break-all font-semibold">{info.data?.upiName} · {info.data?.upiId}</p>{upi && <Button asChild className="mt-3" variant="saffron"><a href={upi}>{L('UPIରେ ଦିଅନ୍ତୁ', 'Pay with UPI')}</a></Button>}</div>
      <div className="space-y-4">
        <h3 className="text-xl font-bold">{L('ପେମେଣ୍ଟ ରସିଦ', 'Payment receipt')}</h3>
        <label className="block">{L('ଦେଇଥିବା ଟଙ୍କା', 'Amount paid')}<Input type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} /></label>
        <label className="block">{L('ମାସ', 'Month')}<Input maxLength={60} value={month} onChange={e => setMonth(e.target.value)} /></label>
        <label className="block">{L('ସ୍କ୍ରିନ୍‌ସଟ୍', 'Receipt screenshot')}<Input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || !(Number(amount) > 0) || !month.trim() || drafts.length > 0} onChange={async e => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file || !me?.id || me.role !== 'student') return;
          if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 20_000_000) { toast.error(L('JPEG, PNG ବା WebP ଫଟୋ ବାଛନ୍ତୁ (20 MB ପର୍ଯ୍ୟନ୍ତ)।', 'Choose a JPEG, PNG or WebP image up to 20 MB.')); return; }
          setBusy(true);
          try {
            await savePaymentDraft({ id: crypto.randomUUID(), profileId: me.id, file, amount: Number(amount), month: month.trim(), createdAt: new Date().toISOString() });
            toast.success(L('ସ୍କ୍ରିନ୍‌ସଟ୍ ଫୋନ୍‌ରେ ସଞ୍ଚିତ; ପଠାଯାଉଛି।', 'Screenshot saved on this phone; sending to Admin.'));
          } catch (error) { toast.error(errMsg(error)); } finally { setBusy(false); }
        }} /></label>
        {busy && <p role="status">{L('ସଞ୍ଚୟ ହେଉଛି…', 'Saving screenshot…')}</p>}
      </div>
    </div>}
    {drafts.map(draft => <div key={draft.id} role="status" className="flex flex-wrap items-center gap-3 border-y py-4"><RefreshCw className="h-5 w-5 text-primary" /><p className="flex-1">₹{draft.amount} · {draft.month} — {L('ଫୋନ୍‌ରେ ସଞ୍ଚିତ; ଇଣ୍ଟରନେଟ୍ ଆସିଲେ ଆପ୍ ଖୋଲିବାରେ ପଠାଯିବ।', 'Saved on this phone. Reopens and retries when internet is available.')}</p><Button variant="outline" onClick={() => window.dispatchEvent(new Event('ssvm-payment-queue'))}>{L('ପୁଣି ପଠାନ୍ତୁ', 'Retry')}</Button><Button variant="ghost" onClick={async () => { if (window.confirm(L('ଏହି ସଞ୍ଚିତ ସ୍କ୍ରିନ୍‌ସଟ୍ ହଟାଇବେ?', 'Remove this saved screenshot?'))) { await removePaymentDraft(draft.id); void qc.invalidateQueries({ queryKey: ['my-fees'] }); } }}>{L('ହଟାନ୍ତୁ', 'Remove')}</Button></div>)}
    <h3 className="text-xl font-bold">{L('ପେମେଣ୍ଟ ଇତିହାସ', 'Payment history')}</h3>
    {!data?.payments.length && <p className="text-muted-foreground">{L('ପେମେଣ୍ଟ ତଥ୍ୟ ନାହିଁ।', 'No payments recorded.')}</p>}
    {data?.payments.map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4"><div><b>₹{p.amount}</b> · {p.month_label}<p className="text-sm text-muted-foreground">{p.ai_notes}</p></div><span className="font-semibold">{p.status}</span>{p.status === 'approved' && <Button variant="outline" onClick={() => setReceipt(p)}><FileText />{L('ରସିଦ', 'Receipt')}</Button>}</div>)}
    <FeeReceipt payment={receipt} onClose={() => setReceipt(null)} />
  </div>;
}

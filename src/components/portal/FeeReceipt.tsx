import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Watermark } from '@/components/site/Watermark';
import { useSite } from '@/components/site/useSite';
import { receiptNumber } from '@/lib/payment-rules';

export type ApprovedReceipt = { id: string; amount: number; month_label: string; txn_id: string; utr: string; created_at: string; approved_at: string | null; student_name: string; class_name: string; status: string };
export function FeeReceipt({ payment, onClose }: { payment: ApprovedReceipt | null; onClose: () => void }) {
  const { logo } = useSite();
  if (!payment || payment.status !== 'approved') return null;
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="fee-receipt max-h-[90vh] overflow-y-auto">
      <Watermark>
        <div className="space-y-5 p-2">
          <img src={logo} alt="SSVM Sankhula school logo" className="mx-auto h-20 w-20 object-contain" />
          <DialogTitle className="text-center leading-relaxed">ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଂଖୁଳା</DialogTitle>
          <DialogDescription className="text-center">Fee Receipt · ଫି ରସିଦ</DialogDescription>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
            <dt>Receipt no.</dt><dd className="break-all font-semibold">{receiptNumber(payment.id)}</dd>
            <dt>Student</dt><dd className="break-words">{payment.student_name}</dd>
            <dt>Class</dt><dd>{payment.class_name}</dd>
            <dt>Month</dt><dd>{payment.month_label}</dd>
            <dt>Amount</dt><dd className="text-xl font-bold">₹{Number(payment.amount).toLocaleString('en-IN')}</dd>
            <dt>UTR</dt><dd className="break-all">{payment.utr || '—'}</dd>
            <dt>Transaction</dt><dd className="break-all">{payment.txn_id || '—'}</dd>
            <dt>Submitted</dt><dd>{new Date(payment.created_at).toLocaleDateString('en-IN')}</dd>
            <dt>Approved</dt><dd>{payment.approved_at ? new Date(payment.approved_at).toLocaleDateString('en-IN') : 'Admin approved'}</dd>
          </dl>
          <p className="border-t pt-4 text-center font-semibold text-primary">Approved by School Admin · ଅନୁମୋଦିତ</p>
        </div>
      </Watermark>
      <Button className="no-print" onClick={() => window.print()}><Printer />Print / Save PDF</Button>
    </DialogContent>
  </Dialog>;
}
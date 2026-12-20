import { z } from 'zod';

export const paymentInput = z.object({
  token: z.string().min(20),
  submissionId: z.string().uuid(),
  base64: z.string().min(20).max(6_000_000),
  mime: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  amount: z.number().finite().positive().max(10_000_000),
  month: z.string().trim().min(1).max(60),
});

export function receiptNumber(id: string) {
  return `SSVM-${id.toUpperCase()}`;
}

export function paymentTransition(current: string, next: string) {
  if (current === 'approved' && next !== 'approved') throw new Error('Approved receipts are permanent.');
  return next;
}
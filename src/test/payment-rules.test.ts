import { describe, expect, it } from 'vitest';
import { paymentInput, paymentTransition, receiptNumber } from '@/lib/payment-rules';

const input = { token: 'a'.repeat(64), submissionId: '11111111-1111-4111-8111-111111111111', base64: 'a'.repeat(30), mime: 'image/png', amount: 1200, month: 'December 2026' };
describe('payment safety', () => {
  it('keeps a unique retry reference on a screenshot submission', () => {
    expect(paymentInput.parse(input).submissionId).toBe('11111111-1111-4111-8111-111111111111');
    expect(paymentInput.safeParse({ ...input, submissionId: '' }).success).toBe(false);
  });
  it('only accepts a finite positive paid amount', () => {
    expect(paymentInput.parse(input).amount).toBe(1200);
    for (const amount of [0, -1, Infinity, NaN]) expect(paymentInput.safeParse({ ...input, amount }).success).toBe(false);
  });
  it('does not turn an approved permanent receipt back into a pending payment', () => {
    expect(() => paymentTransition('approved', 'pending')).toThrow();
    expect(paymentTransition('approved', 'approved')).toBe('approved');
  });
  it('preserves the full unique payment identity in the receipt number', () => {
    expect(receiptNumber('11111111-1111-4111-8111-111111111111')).toBe('SSVM-11111111-1111-4111-8111-111111111111');
  });
});